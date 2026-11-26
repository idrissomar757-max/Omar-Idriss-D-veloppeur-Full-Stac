import { writeFile, mkdir } from "node:fs/promises";
const label = process.argv[2] || "baseline";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const target = await (
  await fetch("http://127.0.0.1:9222/json/new?about:blank", { method: "PUT" })
).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => socket.addEventListener("open", resolve));
let id = 0;
const pending = new Map();
socket.addEventListener("message", ({ data }) => {
  const r = JSON.parse(data);
  if (r.id) {
    const p = pending.get(r.id);
    pending.delete(r.id);
    r.error
      ? p.reject(new Error(JSON.stringify(r.error)))
      : p.resolve(r.result);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const call = ++id;
    pending.set(call, { resolve, reject });
    socket.send(JSON.stringify({ id: call, method, params }));
  });
const evaluate = async (expression) =>
  (await send("Runtime.evaluate", { expression, returnByValue: true })).result
    .value;
await send("Page.enable");
await send("Network.enable");
await send("Network.setBlockedURLs", {
  urls: ["*://fonts.googleapis.com/*", "*://fonts.gstatic.com/*"],
});
await send("Emulation.setDeviceMetricsOverride", {
  width: 1280,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
});
async function ready(selector) {
  for (let i = 0; i < 80; i++) {
    await sleep(250);
    if (
      await evaluate(
        `!!document.querySelector('${selector}') && !document.querySelector('.loading-overlay')`,
      )
    )
      return;
  }
  throw new Error("Navigation timed out");
}
async function snapshot(step) {
  const { result } = await send("Runtime.evaluate", { expression: "window" });
  const { listeners } = await send("DOMDebugger.getEventListeners", {
    objectId: result.objectId,
  });
  return {
    step,
    listeners: Object.fromEntries(
      ["mousemove", "scroll"].map((type) => [
        type,
        listeners.filter((l) => l.type === type).length,
      ]),
    ),
  };
}
await send("Page.navigate", { url: "http://127.0.0.1:8101/" });
await ready(".hero-section");
const snapshots = [await snapshot("home")];
for (let i = 0; i < 3; i++) {
  await evaluate(
    `document.querySelector('a[href$="/projects/clubify"]').click()`,
  );
  await ready(".project-header");
  snapshots.push(await snapshot(`project-${i + 1}`));
  if (process.argv.includes("--check") && i === 0) {
    await evaluate(`document.querySelector('.screenshot-wrapper').focus()`);
    await send("Input.dispatchKeyEvent", {
      type: "keyDown",
      key: "Enter",
      code: "Enter",
      windowsVirtualKeyCode: 13,
    });
    await send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: "Enter",
      code: "Enter",
      windowsVirtualKeyCode: 13,
    });
    await sleep(100);
    if (!(await evaluate(`!!document.querySelector('.lightbox-overlay')`)))
      throw new Error("Keyboard lightbox did not open");
    await send("Input.dispatchKeyEvent", {
      type: "keyDown",
      key: "Escape",
      code: "Escape",
      windowsVirtualKeyCode: 27,
    });
    await send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: "Escape",
      code: "Escape",
      windowsVirtualKeyCode: 27,
    });
    await sleep(100);
    if (
      await evaluate(
        `!!document.querySelector('.lightbox-overlay') || document.body.style.overflow === 'hidden'`,
      )
    )
      throw new Error("Escape did not restore the page");
  }
  await evaluate(`document.querySelector('.back-link').click()`);
  await ready(".hero-section");
  snapshots.push(await snapshot(`home-${i + 1}`));
}
await mkdir("reports/performance", { recursive: true });
await writeFile(
  `reports/performance/${label}-lifecycle.json`,
  JSON.stringify(snapshots, null, 2),
);
console.log(JSON.stringify(snapshots));
socket.close();
await fetch(`http://127.0.0.1:9222/json/close/${target.id}`);
if (process.argv.includes("--check")) {
  const first = snapshots[0].listeners;
  for (const snapshot of snapshots.filter((s) => s.step.startsWith("home"))) {
    if (
      snapshot.listeners.mousemove !== first.mousemove ||
      snapshot.listeners.scroll !== first.scroll
    )
      throw new Error(`Listener growth: ${snapshot.step}`);
  }
  console.log("Navigation cleanup and keyboard lightbox: passed.");
}
