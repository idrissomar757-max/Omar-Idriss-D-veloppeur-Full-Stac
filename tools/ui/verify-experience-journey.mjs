import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const output = "reports/ui/experience-autoplay";
await mkdir(output, { recursive: true });
const target = await (
  await fetch("http://127.0.0.1:9222/json/new?about:blank", { method: "PUT" })
).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.onopen = resolve;
  socket.onerror = reject;
});
let sequence = 0;
const pending = new Map(),
  errors = [],
  checks = [],
  measurements = {};
socket.onmessage = ({ data }) => {
  const event = JSON.parse(data);
  if (event.method === "Runtime.exceptionThrown")
    errors.push(event.params.exceptionDetails.text);
  if (!event.id) return;
  const request = pending.get(event.id);
  pending.delete(event.id);
  event.error
    ? request.reject(new Error(JSON.stringify(event.error)))
    : request.resolve(event.result);
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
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
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(expression, timeout = 16000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await evaluate(expression)) return;
    await pause(100);
  }
  throw new Error(`Timed out: ${expression}`);
}
async function expect(name, expression) {
  assert.equal(await evaluate(expression), true, name);
  checks.push(name);
  console.log("PASS " + name);
}
async function screenshot(name) {
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: false,
  });
  await writeFile(`${output}/${name}.png`, Buffer.from(shot.data, "base64"));
}
async function size(width, height) {
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 500,
  });
  await send("Emulation.setTouchEmulationEnabled", {
    enabled: width < 500,
    maxTouchPoints: 1,
  });
  await pause(250);
}
async function showJourney() {
  await evaluate(
    `(()=>{const component=ng.getComponent(document.querySelector('app-experience-journey'));component.motion.scrollTo(document.querySelector('.experience-journey').getBoundingClientRect().top+scrollY-115,true)})()`,
  );
  await pause(1000);
}
const root = `document.querySelector('.experience-journey')`;
const active = `[...${root}.querySelectorAll('.journey-entry')].findIndex(e=>e.classList.contains('is-current'))`;
const state = `(()=>{const r=${root},v=r.querySelector('.journey-viewport').getBoundingClientRect();return {active:${active},playback:r.dataset.playback,x:new DOMMatrix(getComputedStyle(r.querySelector('.journey-track')).transform).m41,scrollY,horizontal:r.classList.contains('is-horizontal'),overflow:document.documentElement.scrollWidth>innerWidth,clipped:[...r.querySelectorAll('.journey-details')].some(e=>{const b=e.getBoundingClientRect();return b.top<v.top-1||b.bottom>v.bottom+1})}})()`;

try {
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "no-preference" }],
  });
  await size(1440, 1000);
  await send("Page.navigate", { url: "http://localhost:4200/" });
  await send("Page.bringToFront");
  await waitFor(
    `document.querySelectorAll('.journey-entry').length===3&&!document.querySelector('.loading-overlay')&&${root}?.classList.contains('is-horizontal')`,
  );
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 110 });
  await showJourney();
  await expect(
    "Playback starts automatically when the chapter is visible",
    `${root}.dataset.playback==='playing'`,
  );
  await expect(
    "The indicator, counter and playback control group is absent",
    `!document.querySelector('.journey-controls,.journey-pages,.journey-count,.journey-playback')`,
  );
  await expect(
    "The journey does not pin or create a scroll spacer",
    `!${root}.closest('.pin-spacer')`,
  );
  const start = await evaluate(state);
  await screenshot("desktop-first");
  await waitFor(`${active}===1`);
  await pause(1250);
  const middle = await evaluate(state);
  measurements.desktop = { start, middle };
  await expect(
    "The second step appears without scrolling or clicking",
    `${active}===1&&new DOMMatrix(getComputedStyle(${root}.querySelector('.journey-track')).transform).m41 < -20`,
  );
  assert.ok(
    Math.abs(middle.scrollY - start.scrollY) < 2,
    "Autoplay must never move the document",
  );
  checks.push("Autoplay never scrolls the page");
  await screenshot("desktop-middle");
  await waitFor(`${active}===2`);
  await pause(1250);
  measurements.desktop.last = await evaluate(state);
  await expect(
    "The final milestone appears automatically and fits vertically",
    `${active}===2&&!(${state}).clipped`,
  );
  await waitFor(`${active}===0`);
  await pause(1250);
  await expect(
    "Playback loops smoothly to the first milestone",
    `${active}===0&&Math.abs(new DOMMatrix(getComputedStyle(${root}.querySelector('.journey-track')).transform).m41)<1`,
  );

  const article = await evaluate(
    `(()=>{const r=document.querySelector('.journey-details').getBoundingClientRect();return {x:r.x+12,y:r.y+12}})()`,
  );
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...article });
  await waitFor(`${root}.dataset.playback==='paused'`);
  const hovered = await evaluate(active);
  await pause(7500);
  await expect(
    "Hovering readable content pauses the cycle",
    `${active}===${hovered}`,
  );
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 110 });
  await waitFor(`${root}.dataset.playback==='playing'`);

  await waitFor(`${active}===1`);
  await pause(1200);
  await evaluate(
    `document.querySelector('.journey-certificate').focus({preventScroll:true})`,
  );
  await expect(
    "Keyboard focus immediately reveals its milestone and pauses autoplay",
    `${active}===0&&${root}.dataset.playback==='paused'&&Math.abs(new DOMMatrix(getComputedStyle(${root}.querySelector('.journey-track')).transform).m41)<1&&document.activeElement.matches('.journey-certificate')`,
  );
  await evaluate(`document.activeElement.blur()`);
  await waitFor(`${root}.dataset.playback==='playing'`);
  await evaluate(
    `ng.getComponent(document.querySelector('app-experience-journey')).motion.scrollTo(0,true)`,
  );
  await waitFor(`${root}.dataset.playback==='paused'`);
  const offscreen = await evaluate(active);
  await pause(7500);
  await expect(
    "Offscreen playback and chip animation stop",
    `${active}===${offscreen}&&getComputedStyle(document.querySelector('.journey-chip')).animationPlayState==='paused'`,
  );

  await size(1280, 720);
  await showJourney();
  await expect(
    "The compact desktop layout has no clipping or page overflow",
    `!(${state}).clipped&&!(${state}).overflow`,
  );
  await screenshot("desktop-1280x720");
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  await waitFor(`!${root}.classList.contains('is-horizontal')`);
  await pause(250);
  await expect(
    "Reduced motion restores the complete static vertical journey",
    `${root}.dataset.playback===undefined&&[...document.querySelectorAll('.journey-details')].every(e=>getComputedStyle(e).opacity==='1')&&!document.querySelector('.journey-controls')`,
  );
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "no-preference" }],
  });
  await waitFor(`${root}.classList.contains('is-horizontal')`);

  await evaluate(
    `ng.getComponent(document.querySelector('app-experience-journey')).translation.setLanguage('ar')`,
  );
  await pause(350);
  await showJourney();
  await waitFor(`${active}===1`);
  await pause(1250);
  await expect(
    "Arabic autoplay moves in the correct direction",
    `document.documentElement.dir==='rtl'&&new DOMMatrix(getComputedStyle(${root}.querySelector('.journey-track')).transform).m41>20&&!(${state}).overflow`,
  );
  await screenshot("arabic-desktop");
  await evaluate(
    `ng.getComponent(document.querySelector('app-experience-journey')).translation.setLanguage('de')`,
  );
  await pause(350);
  await showJourney();
  await expect(
    "German labels and the compact layout fit",
    `!(${state}).clipped&&!(${state}).overflow&&document.documentElement.lang==='de'`,
  );

  for (const width of [390, 320]) {
    await size(width, 1000);
    await showJourney();
    await expect(
      `Mobile ${width}px uses the readable vertical layout`,
      `!${root}.classList.contains('is-horizontal')&&!document.querySelector('.journey-controls')&&document.documentElement.scrollWidth<=innerWidth&&${root}.dataset.playback===undefined`,
    );
    for (let i = 0; i < 3; i++) {
      await evaluate(
        `(()=>{const e=document.querySelectorAll('.journey-entry')[${i}];ng.getComponent(document.querySelector('app-experience-journey')).motion.scrollTo(e.getBoundingClientRect().top+scrollY-135,true)})()`,
      );
      await pause(850);
      await expect(
        `Mobile ${width}px milestone ${i + 1} becomes readable on scroll`,
        `getComputedStyle(document.querySelectorAll('.journey-details')[${i}]).opacity==='1'&&document.querySelectorAll('.journey-details')[${i}].getBoundingClientRect().right<=innerWidth`,
      );
    }
    await screenshot(`mobile-${width}`);
  }
  await expect(
    "Career data follows the selected language and the real certification destination is preserved",
    `document.querySelectorAll('.journey-entry').length===3&&document.querySelector('.journey-certificate').href==='https://www.linkedin.com/in/omar-idriss-a76217365/'&&!!document.querySelector('.journey-logo')&&document.querySelector('.journey-track').textContent.includes('Praktikant im Jahresabschlussprojekt')`,
  );
  await evaluate(
    `window.__oldJourney=${root};window.__runtimePromise=ng.getComponent(document.querySelector('app-experience-journey')).motion.loadRuntime();document.querySelector('.explore-link').click()`,
  );
  await waitFor(`!document.querySelector('app-experience-journey')`);
  await pause(300);
  await expect(
    "Route cleanup removes playback and all triggers for the old section",
    `(async()=>{const {ScrollTrigger}=await window.__runtimePromise;return !window.__oldJourney.dataset.playback&&!window.__oldJourney.classList.contains('is-horizontal')&&!ScrollTrigger.getAll().some(t=>t.trigger===window.__oldJourney||window.__oldJourney.contains(t.trigger))})()`,
  );
  assert.deepEqual(errors, []);
  checks.push("No browser runtime errors");
  await writeFile(
    `${output}/verification.json`,
    JSON.stringify({ checks, measurements, errors }, null, 2),
  );
  console.log(JSON.stringify({ passed: checks.length, errors, output }));
} catch (error) {
  console.error(error);
  await screenshot("failure").catch(() => {});
  await writeFile(
    `${output}/verification.json`,
    JSON.stringify(
      { checks, measurements, errors, error: error.message },
      null,
      2,
    ),
  );
  process.exitCode = 1;
} finally {
  socket.close();
  await fetch("http://127.0.0.1:9222/json/close/" + target.id);
}
