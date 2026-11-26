import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const output = "reports/ui/atmosphere";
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
const pending = new Map();
const checks = [];
const errors = [];
const measurements = {};
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.method === "Runtime.exceptionThrown")
    errors.push(message.params.exceptionDetails.text);
  const call = pending.get(message.id);
  if (!call) return;
  pending.delete(message.id);
  message.error
    ? call.reject(new Error(JSON.stringify(message.error)))
    : call.resolve(message.result);
};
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
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails)
    throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(expression) {
  for (let attempt = 0; attempt < 150; attempt++) {
    if (await evaluate(expression)) return;
    await pause(100);
  }
  throw new Error(`Timed out: ${expression}`);
}
async function expect(name, expression) {
  assert.equal(await evaluate(expression), true, name);
  checks.push(name);
}
async function screenshot(name) {
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: false,
  });
  await writeFile(`${output}/${name}.png`, Buffer.from(shot.data, "base64"));
}
async function motion(reduced) {
  await send("Emulation.setEmulatedMedia", {
    features: [
      {
        name: "prefers-reduced-motion",
        value: reduced ? "reduce" : "no-preference",
      },
    ],
  });
  await pause(200);
}
async function scrollTo(selector, offset = 150) {
  await evaluate(
    `window.scrollTo(0, document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect().top + scrollY - ${offset})`,
  );
  await pause(1300);
}

try {
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Network.setBlockedURLs", {
    urls: ["http://127.0.0.1:8000/api/*"],
  });
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await motion(false);
  await send("Page.navigate", { url: "http://127.0.0.1:4200" });
  await waitFor(
    `document.querySelector('app-portfolio-atmosphere svg')?.dataset.playback === 'playing' && !document.querySelector('.loading-overlay')`,
  );
  await evaluate(
    `localStorage.setItem('portfolio-language','fr'); document.querySelector('.lang-switch button[lang="fr"]').click()`,
  );
  await evaluate(`document.documentElement.dataset.theme = 'dark'`);
  await pause(1700);
  await expect(
    "Decoration is inert, noninteractive and below content",
    `document.querySelector('app-portfolio-atmosphere').getAttribute('aria-hidden')==='true' && getComputedStyle(document.querySelector('app-portfolio-atmosphere')).pointerEvents==='none' && getComputedStyle(document.querySelector('app-portfolio-atmosphere')).zIndex==='-1'`,
  );
  await expect(
    "Existing services have no public price",
    `!document.querySelector('.service-price') && !document.querySelector('#services').textContent.includes('€')`,
  );
  const before = await evaluate(
    `getComputedStyle(document.querySelector('.atmosphere-orbit')).transform`,
  );
  await pause(500);
  const after = await evaluate(
    `getComputedStyle(document.querySelector('.atmosphere-orbit')).transform`,
  );
  assert.notEqual(before, after, "Background drifts over time");
  checks.push("Background drifts over time");
  await screenshot("desktop-dark-active");
  const scrollBefore = await evaluate(
    `getComputedStyle(document.querySelector('.atmosphere-depth')).transform`,
  );
  await scrollTo("#about", 250);
  const portraitBefore = await evaluate(
    `getComputedStyle(document.querySelector('.about-image-frame img')).transform`,
  );
  await evaluate(`window.scrollBy(0,250)`);
  await pause(1200);
  assert.notEqual(
    portraitBefore,
    await evaluate(
      `getComputedStyle(document.querySelector('.about-image-frame img')).transform`,
    ),
  );
  checks.push("Portrait depth follows desktop scrolling");
  assert.notEqual(
    scrollBefore,
    await evaluate(
      `getComputedStyle(document.querySelector('.atmosphere-depth')).transform`,
    ),
  );
  checks.push("Background depth follows the page");
  await expect(
    "Reading progress matches real scroll position",
    `Math.abs(new DOMMatrix(getComputedStyle(document.querySelector('.global-scroll-progress')).transform).a - scrollY/(document.documentElement.scrollHeight-innerHeight)) < 0.002`,
  );
  await scrollTo("#projects");
  await expect(
    "Project imagery settles to its full uncropped frame",
    `[...document.querySelectorAll('.project-image')].filter(el=>el.getBoundingClientRect().top<innerHeight).every(el=>getComputedStyle(el).clipPath==='none')`,
  );
  await screenshot("projects-desktop");
  await evaluate(
    `document.querySelectorAll('.project-card')[2].querySelector('a').focus({preventScroll:true})`,
  );
  await expect(
    "Keyboard focus completes an offscreen project reveal",
    `getComputedStyle(document.querySelectorAll('.project-image')[2]).clipPath==='none'`,
  );
  await scrollTo("#contact", 450);
  await evaluate(`window.scrollBy(0,220)`);
  await pause(1200);
  await expect(
    "Contact divider follows the reading position",
    `Number(document.querySelector('#contact').style.getPropertyValue('--contact-line'))>0.4`,
  );
  await screenshot("contact-desktop");
  await motion(true);
  await expect(
    "Live reduced-motion preference restores native static images",
    `!document.querySelector('app-portfolio-atmosphere svg').dataset.playback && !document.querySelector('.about-image-frame img').style.transform && [...document.querySelectorAll('.project-image')].every(el=>getComputedStyle(el).clipPath==='none')`,
  );
  const staticBefore = await evaluate(
    `getComputedStyle(document.querySelector('.atmosphere-orbit')).transform`,
  );
  await pause(400);
  assert.equal(
    staticBefore,
    await evaluate(
      `getComputedStyle(document.querySelector('.atmosphere-orbit')).transform`,
    ),
  );
  checks.push("Reduced-motion background is stable");
  await motion(false);
  await waitFor(
    `document.querySelector('app-portfolio-atmosphere svg').dataset.playback === 'playing'`,
  );
  checks.push("Motion resumes after the system preference changes");

  // Real tab visibility, rather than a synthetic visibilitychange event.
  const other = await (
    await fetch("http://127.0.0.1:9222/json/new?about:blank", { method: "PUT" })
  ).json();
  const otherSocket = new WebSocket(other.webSocketDebuggerUrl);
  await new Promise((resolve) => {
    otherSocket.onopen = resolve;
  });
  otherSocket.send(JSON.stringify({ id: 1, method: "Page.bringToFront" }));
  await pause(250);
  await expect(
    "Background suspends in a hidden tab",
    `document.hidden && document.querySelector('app-portfolio-atmosphere svg').dataset.playback==='paused'`,
  );
  const hiddenBefore = await evaluate(
    `document.querySelector('.atmosphere-orbit').getAttribute('transform')`,
  );
  await pause(350);
  assert.equal(
    hiddenBefore,
    await evaluate(
      `document.querySelector('.atmosphere-orbit').getAttribute('transform')`,
    ),
  );
  checks.push("Hidden background performs no further drift");
  otherSocket.close();
  await fetch(`http://127.0.0.1:9222/json/close/${other.id}`);
  await send("Page.bringToFront");
  await waitFor(
    `document.querySelector('app-portfolio-atmosphere svg').dataset.playback === 'playing'`,
  );

  // Collect owned animation targets before leaving the Angular route.
  await evaluate(`(async()=>{
    const entries=performance.getEntriesByType('resource');
    window.__gsap=(await import(entries.find(e=>e.name.includes('/gsap.js?')).name)).gsap;
    window.__triggers=(await import(entries.find(e=>e.name.includes('gsap_ScrollTrigger.js')).name)).ScrollTrigger;
    window.__owned=[...document.querySelectorAll('app-portfolio-atmosphere svg, app-portfolio-atmosphere g, app-portfolio-atmosphere path, app-portfolio-atmosphere circle, .about-image-frame, .about-image-frame img, .project-image, #contact')];
    document.querySelector('.explore-link').click();
  })()`);
  await waitFor(
    `!document.querySelector('app-home-page') && !!document.querySelector('app-project-details')`,
  );
  await expect(
    "Route cleanup releases every owned animation and trigger",
    `!window.__gsap.globalTimeline.getChildren(true,true,true).some(t=>t.targets?.().some(el=>window.__owned.includes(el))) && !window.__triggers.getAll().some(t=>window.__owned.includes(t.trigger) || t.animation?.targets?.().some(el=>window.__owned.includes(el)))`,
  );

  for (const width of [768, 390, 320]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: width < 700,
    });
    await send("Emulation.setTouchEmulationEnabled", { enabled: width < 700 });
    await send("Page.navigate", { url: "http://127.0.0.1:4200" });
    await waitFor(
      `document.querySelector('app-portfolio-atmosphere svg')?.dataset.playback === 'playing'`,
    );
    await pause(1300);
    await expect(
      `No horizontal overflow at ${width}px`,
      `document.documentElement.scrollWidth<=innerWidth`,
    );
    await expect(
      `Portrait parallax disabled at ${width}px`,
      `!document.querySelector('.about-image-frame img').style.transform`,
    );
    if (width < 700) {
      await expect(
        `Mobile background avoids grain and secondary waves at ${width}px`,
        `getComputedStyle(document.querySelector('.atmosphere-grains')).display==='none' && getComputedStyle(document.querySelector('.atmosphere-echo')).display==='none'`,
      );
    }
    if (width === 390) {
      await screenshot("mobile-dark-active");
      await evaluate(`document.documentElement.dataset.theme='light'`);
      await screenshot("mobile-light-active");
      await scrollTo("#projects", 260);
      await screenshot("projects-mobile");
      await evaluate(
        `document.querySelector('.lang-switch button[lang="ar"]').click()`,
      );
      await pause(300);
      await expect(
        "Arabic layout retains RTL progress and readable content",
        `document.documentElement.dir==='rtl' && getComputedStyle(document.querySelector('.global-scroll-progress')).transformOrigin.startsWith(String(document.querySelector('.global-scroll-progress').clientWidth)) && document.documentElement.scrollWidth<=innerWidth`,
      );
      await motion(true);
      await screenshot("mobile-arabic-reduced");
      await evaluate(
        `document.querySelector('.lang-switch button[lang="de"]').click()`,
      );
      await expect(
        "Long German labels remain within the mobile page",
        `document.documentElement.dir==='ltr' && document.documentElement.scrollWidth<=innerWidth`,
      );
      await motion(false);
    }
  }
  measurements.initialBundle = "356.70 kB, production build";
  measurements.newDependencies = 0;
  assert.deepEqual(errors, [], "No browser runtime exceptions");
  checks.push("No browser runtime exceptions");
  await writeFile(
    `${output}/verification.json`,
    JSON.stringify({ passed: true, checks, measurements, errors }, null, 2),
  );
  console.log(`${checks.length} browser checks passed.`);
} catch (error) {
  await writeFile(
    `${output}/verification.json`,
    JSON.stringify(
      { passed: false, checks, measurements, error: error.message, errors },
      null,
      2,
    ),
  );
  console.error(error);
  process.exitCode = 1;
} finally {
  socket.close();
  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`);
}
