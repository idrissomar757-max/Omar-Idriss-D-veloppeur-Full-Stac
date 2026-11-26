import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const origin = process.env.UI_ORIGIN ?? "http://127.0.0.1:4200";
const output = "reports/ui/smooth-scroll";
await mkdir(output, { recursive: true });
const target = await fetch("http://127.0.0.1:9222/json/new?about:blank", {
  method: "PUT",
}).then((r) => r.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.onopen = resolve;
  socket.onerror = reject;
});
let sequence = 0;
const pending = new Map();
const errors = [];
const checks = [];
const measurements = {};
socket.onmessage = ({ data }) => {
  const event = JSON.parse(data);
  if (event.method === "Runtime.exceptionThrown")
    errors.push(event.params.exceptionDetails.text);
  if (!event.id) return;
  const call = pending.get(event.id);
  pending.delete(event.id);
  if (event.error) call.reject(new Error(JSON.stringify(event.error)));
  else call.resolve(event.result);
};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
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
async function waitFor(expression, timeout = 12000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await evaluate(expression)) return;
    await pause(50);
  }
  const state = await evaluate(
    `(()=>{const home=document.querySelector('app-home-page'),m=home&&ng.getComponent(home).motion,l=m?.scroller?.lenis;return {url:location.href,scrollY,aboutTop:document.querySelector('#about')?.getBoundingClientRect().top,header:document.querySelector('.site-nav')?.getBoundingClientRect().height,lenis:l&&{actual:l.actualScroll,target:l.targetScroll,animated:l.animatedScroll,scrolling:l.isScrolling}}})()`,
  );
  throw new Error(`Timed out: ${expression}; state: ${JSON.stringify(state)}`);
}
async function reduced(value) {
  await send("Emulation.setEmulatedMedia", {
    features: [
      {
        name: "prefers-reduced-motion",
        value: value ? "reduce" : "no-preference",
      },
    ],
  });
}
async function click(selector) {
  await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
}
async function open(path = "/") {
  await send("Page.navigate", { url: origin + path });
  await waitFor(
    `!!document.querySelector('.hero-name')&&!document.querySelector('.loading-overlay')`,
  );
}
async function frames(count = 80) {
  return evaluate(
    `new Promise(resolve=>{const values=[];function sample(){values.push(scrollY);if(values.length===${count})resolve(values);else requestAnimationFrame(sample)}requestAnimationFrame(sample)})`,
  );
}
async function wheel(deltaY) {
  await send("Input.dispatchMouseEvent", {
    type: "mouseWheel",
    x: 700,
    y: 700,
    deltaX: 0,
    deltaY,
  });
}
function momentum(values) {
  return {
    first: values[0],
    midway: values[15],
    last: values.at(-1),
    movingFrames: values.filter((value, i) => i && value !== values[i - 1])
      .length,
    largestStep: Math.max(
      ...values.slice(1).map((value, i) => Math.abs(value - values[i])),
    ),
  };
}
const aligned = (id) =>
  `!!document.querySelector('#${id}')&&!!document.querySelector('.site-nav')&&Math.abs(document.querySelector('#${id}').getBoundingClientRect().top-(document.querySelector('.site-nav').getBoundingClientRect().height+24))<5`;
async function check(name, run) {
  try {
    await run();
    checks.push({ name, passed: true });
    console.log(`PASS ${name}`);
  } catch (error) {
    checks.push({ name, passed: false, error: error.message });
    console.log(`FAIL ${name}: ${error.message}`);
  }
}

try {
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Page.bringToFront");
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Network.setBlockedURLs", {
    urls: ["http://127.0.0.1:8000/api/*"],
  });
  await reduced(false);
  await open();
  await waitFor(`document.documentElement.dataset.scrollEngine==='lenis'`);

  await check(
    "Wheel input has continuous inertia without overshoot",
    async () => {
      await wheel(700);
      const values = await frames();
      const result = (measurements.wheel = momentum(values));
      assert.ok(
        result.first < 350 && result.movingFrames > 20,
        JSON.stringify(result),
      );
      assert.ok(Math.abs(result.last - 700) < 3, JSON.stringify(result));
      assert.ok(
        values.every((value, i) => !i || value >= values[i - 1]),
        "Scroll reversed unexpectedly",
      );
    },
  );

  await check(
    "Smooth scrolling starts automatically without an activation button",
    async () => {
      await reduced(true);
      await open("/");
      await waitFor(`document.documentElement.dataset.scrollEngine==='lenis'`);
      await evaluate(`window.scrollTo({top:0,behavior:'instant'})`);
      await wheel(700);
      const result = (measurements.optInWheel = momentum(await frames()));
      assert.equal(
        await evaluate(
          `!!document.querySelector('.motion-toggle,.motion-controls')`,
        ),
        false,
        "Activation control must be removed",
      );
      assert.ok(
        result.first < 350 && result.movingFrames > 20,
        JSON.stringify(result),
      );
      assert.ok(Math.abs(result.last - 700) < 3, JSON.stringify(result));
    },
  );

  await reduced(false);
  await check(
    "ScrollTrigger follows the current scroll position on each GSAP frame",
    async () => {
      await waitFor(
        `!!document.querySelector('#projects-title.kinetic-ready')`,
      );
      await click('.nav-links a[href="#projects"]');
      await waitFor(aligned("projects"));
      await evaluate(
        `(async()=>{const entries=performance.getEntriesByType('resource');const {gsap}=await import(entries.find(e=>/\\/gsap\\.js\\?/.test(e.name)).name);const {ScrollTrigger}=await import(entries.find(e=>e.name.includes('gsap_ScrollTrigger.js')).name);const trigger=ScrollTrigger.getAll().find(t=>t.trigger.id==='projects-title');let maximum=0,samples=0;const probe=()=>{const expected=Math.max(0,Math.min(1,(scrollY-trigger.start)/(trigger.end-trigger.start)));maximum=Math.max(maximum,Math.abs(expected-trigger.progress));samples++};gsap.ticker.add(probe);window.__finishScrollProbe=()=>{gsap.ticker.remove(probe);delete window.__finishScrollProbe;return {maximum,samples}}})()`,
      );
      await wheel(-550);
      await frames();
      const result = (measurements.synchronization = await evaluate(
        "window.__finishScrollProbe()",
      ));
      assert.ok(
        result.samples > 20 && result.maximum < 0.002,
        JSON.stringify(result),
      );
    },
  );

  await check(
    "Keyboard navigation takes over immediately during wheel inertia",
    async () => {
      await click(".back-to-top");
      await waitFor("scrollY<2");
      await evaluate(
        `document.body.tabIndex=-1;document.body.focus({preventScroll:true})`,
      );
      await wheel(650);
      await frames(4);
      for (const type of ["keyDown", "keyUp"])
        await send("Input.dispatchKeyEvent", {
          type,
          key: "PageDown",
          code: "PageDown",
          windowsVirtualKeyCode: 34,
        });
      const result = (measurements.keyboardTakeover = momentum(await frames()));
      await evaluate(`document.body.removeAttribute('tabindex')`);
      assert.ok(result.last > 900, JSON.stringify(result));
    },
  );

  await check(
    "Anchor navigation and browser Back preserve the correct section",
    async () => {
      measurements.beforeAbout = await evaluate(
        `(()=>{const c=ng.getComponent(document.querySelector('app-home-page')),l=c.motion.scroller.lenis;return {scrollY,actual:l.actualScroll,target:l.targetScroll,top:document.querySelector('#about').getBoundingClientRect().top,header:document.querySelector('.site-nav').getBoundingClientRect().height,fonts:document.fonts.status}})()`,
      );
      await click('.nav-links a[href="#about"]');
      await waitFor(aligned("about"));
      await click('.nav-links a[href="#contact"]');
      await waitFor(aligned("contact"));
      await evaluate(`history.back()`);
      await waitFor(`location.hash==='#about'`);
      await pause(1000);
      const offset = (measurements.anchorBackOffset = await evaluate(
        `document.querySelector('#about').getBoundingClientRect().top-document.querySelector('.site-nav').getBoundingClientRect().height`,
      ));
      assert.ok(
        Math.abs(offset - 24) < 5,
        `About offset: ${offset}px (expected 24px)`,
      );
    },
  );

  await check(
    "Direct fragment links align below the sticky header",
    async () => {
      await open("/#projects");
      await pause(500);
      const offset = (measurements.directFragmentOffset = await evaluate(
        `document.querySelector('#projects').getBoundingClientRect().top-document.querySelector('.site-nav').getBoundingClientRect().height`,
      ));
      assert.ok(
        Math.abs(offset - 24) < 5,
        `Projects offset: ${offset}px (expected 24px)`,
      );
    },
  );

  await check(
    "Opening a project then going Back restores the previous position",
    async () => {
      const previous = await evaluate("scrollY");
      await click(".explore-link");
      await waitFor(
        `!!document.querySelector('.project-header')&&!document.querySelector('.loading-overlay')`,
      );
      await pause(300);
      await evaluate("history.back()");
      await waitFor(`!!document.querySelector('.hero-name')`);
      await pause(800);
      const restored = (measurements.routeBack = {
        previous,
        restored: await evaluate("scrollY"),
      });
      assert.ok(
        Math.abs(restored.previous - restored.restored) < 5,
        JSON.stringify(restored),
      );
      const values = await frames(20);
      assert.ok(
        Math.max(...values) - Math.min(...values) < 3,
        "Restored position drifts",
      );
    },
  );

  await check(
    "Scroll stays automatic across system preference changes",
    async () => {
      const previous = await evaluate("scrollY");
      await reduced(true);
      await pause(100);
      await reduced(false);
      await pause(100);
      assert.equal(
        await evaluate("document.documentElement.dataset.scrollEngine"),
        "lenis",
      );
      assert.ok(
        Math.abs((await evaluate("scrollY")) - previous) < 3,
        "Position jumps when preferences change",
      );
    },
  );

  await check("No browser exceptions", async () =>
    assert.deepEqual(errors, []),
  );
} finally {
  const passed = checks.length > 0 && checks.every((check) => check.passed);
  await writeFile(
    `${output}/verification.json`,
    JSON.stringify({ passed, checks, measurements, errors }, null, 2),
  );
  process.exitCode = passed ? 0 : 1;
  socket.close();
  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`);
}
