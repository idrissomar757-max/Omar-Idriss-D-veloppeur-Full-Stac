import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const label = process.argv[2] || "baseline";
const samples = Number(process.argv[3] || 3);
const output = resolve(`reports/performance/${label}-browser.json`);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const target = await (
  await fetch("http://127.0.0.1:9222/json/new?about:blank", { method: "PUT" })
).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve);
  socket.addEventListener("error", reject);
});
let sequence = 0;
const pending = new Map();
let network = new Map(),
  errors = [],
  inflight = new Set();
socket.addEventListener("message", ({ data }) => {
  const event = JSON.parse(data);
  if (event.id) {
    const call = pending.get(event.id);
    pending.delete(event.id);
    if (event.error) call?.reject(new Error(JSON.stringify(event.error)));
    else call?.resolve(event.result);
  }
  const p = event.params;
  if (event.method === "Network.requestWillBeSent") {
    network.set(p.requestId, {
      url: p.request.url,
      type: p.type,
      started: p.timestamp,
    });
    inflight.add(p.requestId);
  }
  if (event.method === "Network.responseReceived") {
    Object.assign(network.get(p.requestId) || {}, {
      status: p.response.status,
      ttfbMs:
        (p.timestamp - (network.get(p.requestId)?.started || p.timestamp)) *
        1000,
    });
  }
  if (event.method === "Network.loadingFinished") {
    Object.assign(network.get(p.requestId) || {}, {
      bytes: p.encodedDataLength,
      durationMs:
        (p.timestamp - (network.get(p.requestId)?.started || p.timestamp)) *
        1000,
    });
    inflight.delete(p.requestId);
  }
  if (event.method === "Network.dataReceived") {
    const request = network.get(p.requestId);
    if (request)
      request.receivedBytes =
        (request.receivedBytes || 0) + p.encodedDataLength;
  }
  if (event.method === "Network.loadingFailed") {
    inflight.delete(p.requestId);
    Object.assign(network.get(p.requestId) || {}, { failed: p.errorText });
  }
  if (event.method === "Runtime.exceptionThrown")
    errors.push(p.exceptionDetails.text);
});
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails)
    throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
await send("Page.enable");
await send("Network.enable");
await send("Runtime.enable");
await send("Performance.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Network.setBlockedURLs", {
  urls: ["*://fonts.googleapis.com/*", "*://fonts.gstatic.com/*"],
});
await send("Emulation.setDeviceMetricsOverride", {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
await send("Emulation.setTouchEmulationEnabled", { enabled: true });
await send("Emulation.setCPUThrottlingRate", { rate: 4 });
await send("Network.emulateNetworkConditions", {
  offline: false,
  latency: 150,
  downloadThroughput: 200000,
  uploadThroughput: 100000,
});
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `
  window.__perf = { lcpMs: null, lcpElement: null, cls: 0, longTasks: [], rafCallbacks: 0 };
  const scheduleFrame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = callback => scheduleFrame(time => { window.__perf.rafCallbacks++; callback(time); });
  new PerformanceObserver(list => { for (const e of list.getEntries()) { window.__perf.lcpMs = e.startTime; window.__perf.lcpElement = e.element?.outerHTML.slice(0, 300); } }).observe({type:'largest-contentful-paint', buffered:true});
  new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__perf.cls += e.value; }).observe({type:'layout-shift', buffered:true});
  new PerformanceObserver(list => { for (const e of list.getEntries()) window.__perf.longTasks.push(e.duration); }).observe({type:'longtask', buffered:true});
`,
});
const runs = [];
for (const path of process.argv[4]
  ? [process.argv[4]]
  : ["/", "/projects/clubify"]) {
  for (let sample = 0; sample < samples; sample++) {
    await send("Page.navigate", { url: "about:blank" });
    await sleep(100);
    network = new Map();
    errors = [];
    inflight = new Set();
    await send("Network.clearBrowserCache");
    const started = Date.now();
    await send("Page.navigate", { url: `http://127.0.0.1:8101${path}` });
    await sleep(Math.max(0, 15000 - (Date.now() - started)));
    for (const request of network.values())
      request.bytes ??= request.receivedBytes || 0;
    const timing = await evaluate(
      `({ ...window.__perf, paints: performance.getEntriesByType('paint').map(e=>({name:e.name,ms:e.startTime})), images: [...document.images].map(i=>({src:i.currentSrc,width:i.naturalWidth,height:i.naturalHeight,complete:i.complete})), title:document.title, horizontalOverflow:document.documentElement.scrollWidth > innerWidth, loading:!!document.querySelector('.loading-overlay') })`,
    );
    const metrics = (await send("Performance.getMetrics")).metrics;
    const result = {
      path,
      sample,
      elapsedMs: Date.now() - started,
      timing,
      metrics,
      requests: [...network.values()],
      errors,
    };
    runs.push(result);
    if (!sample) {
      const shot = await send("Page.captureScreenshot", { format: "png" });
      await mkdir(".performance", { recursive: true });
      await writeFile(
        `.performance/${label}-${path === "/" ? "home" : "project"}.png`,
        Buffer.from(shot.data, "base64"),
      );
    }
    console.log(
      JSON.stringify({
        path,
        sample,
        lcpMs: timing.lcpMs,
        cls: timing.cls,
        bytes: result.requests.reduce((n, r) => n + (r.bytes || 0), 0),
        apiRequests: result.requests.filter((r) => r.url.includes("/api/"))
          .length,
        longTasks: timing.longTasks.length,
        errors,
      }),
    );
  }
}
await mkdir(resolve("reports/performance"), { recursive: true });
await writeFile(
  output,
  JSON.stringify(
    {
      protocol: {
        viewport: "390x844",
        touch: true,
        cpuSlowdown: 4,
        downloadBytesPerSecond: 200000,
        latencyMs: 150,
        cache: "cold",
        externalFonts: "blocked equally",
        observationWindowMs: 15000,
      },
      runs,
    },
    null,
    2,
  ),
);
socket.close();
await fetch(`http://127.0.0.1:9222/json/close/${target.id}`);
console.log(output);
