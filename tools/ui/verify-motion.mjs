import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const output = "reports/ui/motion";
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
  event.error
    ? call.reject(new Error(JSON.stringify(event.error)))
    : call.resolve(event.result);
};
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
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
async function waitFor(expression, timeout = 15000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await evaluate(expression)) return;
    await pause(80);
  }
  throw new Error(`Timed out: ${expression}`);
}
async function expect(name, expression) {
  assert.equal(await evaluate(expression), true, name);
  checks.push(name);
}
async function click(selector) {
  await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  await pause(100);
}
async function key(key, code, keyCode) {
  for (const type of ["keyDown", "keyUp"])
    await send("Input.dispatchKeyEvent", {
      type,
      key,
      code,
      windowsVirtualKeyCode: keyCode,
      ...(type === "keyDown" && key === " " ? { text: " " } : {}),
    });
  await pause(120);
}
async function screenshot(name, imageOnly = false) {
  const clip = imageOnly
    ? await evaluate(
        `(()=>{const r=document.querySelector('.project-image img').getBoundingClientRect();return {x:r.left,y:r.top+scrollY,width:r.width,height:r.height,scale:1}})()`,
      )
    : undefined;
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: imageOnly,
    ...(clip ? { clip } : {}),
  });
  await writeFile(`${output}/${name}.png`, Buffer.from(shot.data, "base64"));
  return shot.data;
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
async function hoverImage() {
  await evaluate(
    `document.querySelector('.project-image img').scrollIntoView({block:'center',behavior:'instant'})`,
  );
  await pause(150);
  const rect = await evaluate(
    `(()=>{const r=document.querySelector('.project-image img').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width}})()`,
  );
  await send("Input.dispatchMouseEvent", {
    type: "mouseMoved",
    x: rect.x,
    y: rect.y,
  });
  await waitFor(`!!document.querySelector('.is-liquid-active canvas')`);
  for (const offset of [-90, 90, -60, 65]) {
    await send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: rect.x + offset,
      y: rect.y + offset / 4,
    });
    await pause(25);
  }
  return rect;
}

async function sampleLiquid() {
  return evaluate(
    `(()=>{const gl=document.querySelector('.is-liquid-active canvas').getContext('webgl'),p=gl.getParameter(gl.CURRENT_PROGRAM),read=name=>{const value=gl.getUniform(p,gl.getUniformLocation(p,name));return typeof value==='number'?value:Array.from(value)};return {velocity:read('uVelocity'),mouse:read('uMouse'),near:read('uWakeNear'),far:read('uWakeFar'),strength:read('uStrength')}})()`,
  );
}
async function sweepImage(delay) {
  await send("Input.dispatchMouseEvent", {
    type: "mouseMoved",
    x: 1400,
    y: 900,
  });
  await waitFor(`!document.querySelector('.is-liquid-active')`);
  const rect = await evaluate(
    `(()=>{const r=document.querySelector('.project-image img').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width}})()`,
  );
  const distance = Math.min(120, rect.width * 0.23);
  await send("Input.dispatchMouseEvent", {
    type: "mouseMoved",
    x: rect.x - distance,
    y: rect.y,
  });
  await waitFor(`!!document.querySelector('.is-liquid-active')`);
  for (let step = 1; step <= 8; step++) {
    await send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: rect.x - distance + (distance * step) / 4,
      y: rect.y,
    });
    await pause(delay);
  }
  return { rect, distance, sample: await sampleLiquid() };
}

try {
  await send("Page.enable");
  await send("Page.bringToFront");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await send("Network.setBlockedURLs", {
    urls: ["http://127.0.0.1:8000/api/*"],
  });
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await reduced(false);
  await send("Page.navigate", { url: "http://127.0.0.1:4200" });
  await waitFor(
    `document.documentElement?.dataset.scrollEngine==='lenis' && !!document.querySelector('.hero-name.kinetic-ready')`,
  );
  await expect(
    "Smooth scrolling starts automatically without an activation switch",
    `!document.querySelector('.motion-toggle,.motion-controls')&&document.documentElement.dataset.scrollEngine==='lenis'`,
  );
  await expect(
    "Progressive title retains original readable text",
    `(()=>{const text=document.querySelector('.hero-name > .kinetic-source').textContent;return text.includes('Omar')&&text.includes('Idriss')&&text.trim().endsWith('.')})()`,
  );
  await expect(
    "Animated layer is hidden from assistive technology",
    `[...document.querySelectorAll('.kinetic-visual')].every(el=>el.getAttribute('aria-hidden')==='true'&&el.inert)`,
  );
  await expect(
    "Hero characters are animated individually",
    `document.querySelectorAll('.hero-name .kinetic-char').length===11`,
  );
  await pause(1400);
  await expect(
    "Hero title settles completely visible",
    `[...document.querySelectorAll('.hero-name .kinetic-char')].every(el=>Number(getComputedStyle(el).opacity)>.99)`,
  );
  await expect(
    "Brand punctuation stays on the name's baseline",
    `(()=>{const letters=[...document.querySelectorAll('.hero-name .kinetic-char')],last=letters.at(-1),previous=letters.at(-2),a=last.getBoundingClientRect(),b=previous.getBoundingClientRect();return last.textContent==='.'&&Math.abs(a.top-b.top)<3&&a.left>=b.right-3})()`,
  );
  await screenshot("home-desktop");

  await send("Input.dispatchMouseEvent", {
    type: "mouseWheel",
    x: 650,
    y: 650,
    deltaX: 0,
    deltaY: 620,
  });
  const samples = await evaluate(
    `new Promise(resolve=>{const values=[];function sample(){values.push(scrollY);if(values.length===75)resolve(values);else requestAnimationFrame(sample);}requestAnimationFrame(sample);})`,
  );
  measurements.scroll = {
    early: samples[0],
    midway: samples[15],
    settled: samples.at(-1),
    movingFrames: samples.filter(
      (value, index) => index && value !== samples[index - 1],
    ).length,
  };
  assert.ok(
    samples[0] < samples[15] &&
      samples[15] <= samples.at(-1) &&
      samples.filter((value, index) => index && value !== samples[index - 1])
        .length > 10,
    "Wheel scrolling has measured multi-frame momentum",
  );
  checks.push("Wheel scrolling has measured multi-frame momentum");
  const beforeKeyboard = await evaluate("scrollY");
  await evaluate(
    `document.body.tabIndex=-1;document.body.focus({preventScroll:true})`,
  );
  await key("PageDown", "PageDown", 34);
  await pause(220);
  assert.ok(
    (await evaluate("scrollY")) > beforeKeyboard,
    "Keyboard scrolling remains available",
  );
  checks.push("Keyboard scrolling remains available");
  await evaluate(`document.body.removeAttribute('tabindex')`);
  await click('.hero-actions a[href="#projects"]');
  await waitFor(
    `Math.abs(document.querySelector('#projects').getBoundingClientRect().top-(document.querySelector('.site-nav').getBoundingClientRect().height+24))<4`,
  );
  const heroReplay = await evaluate(
    `new Promise(resolve=>{document.querySelector('.back-to-top').click();let frames=0,animated=false;function sample(){animated||=[...document.querySelectorAll('.hero-name .kinetic-char')].some(el=>Number(getComputedStyle(el).opacity)<.99);if(++frames===120)resolve(animated);else requestAnimationFrame(sample);}requestAnimationFrame(sample);})`,
  );
  assert.ok(heroReplay, "Returning to the hero replays its letter animation");
  checks.push("Returning to the hero replays its letter animation");
  await waitFor("scrollY<2");

  await expect(
    "The large project heading reads Projets",
    `document.querySelector('#projects-title .kinetic-source').textContent==='Projets'`,
  );
  await expect(
    "Perspective reaches the nested animated letters",
    `getComputedStyle(document.querySelector('.kinetic-visual')).transformStyle==='preserve-3d'&&getComputedStyle(document.querySelector('.kinetic-word')).transformStyle==='preserve-3d'`,
  );
  const letterFrames = await evaluate(
    `new Promise(resolve=>{const host=document.querySelector('#projects-title');document.querySelector('.hero-actions a[href="#projects"]').click();const frames=[];function sample(){frames.push([...host.querySelectorAll('.kinetic-char')].map(el=>{const s=getComputedStyle(el),m=new DOMMatrix(s.transform);return {angle:Math.atan2(m.m23,m.m22)*180/Math.PI,scale:Math.hypot(m.m21,m.m22,m.m23),opacity:Number(s.opacity),hint:s.willChange}}));if(frames.length===150)resolve(frames);else requestAnimationFrame(sample)}requestAnimationFrame(sample)})`,
  );
  const flatFrames = letterFrames.flat();
  measurements.kinetic = {
    characters: letterFrames[0].length,
    maximumRotation: Math.max(...flatFrames.map((letter) => letter.angle)),
    elasticOvershoot: Math.min(...flatFrames.map((letter) => letter.angle)),
    maximumStretch: Math.max(...flatFrames.map((letter) => letter.scale)),
    staggerSpread: Math.max(
      ...letterFrames.map(
        (frame) =>
          Math.max(...frame.map((l) => l.angle)) -
          Math.min(...frame.map((l) => l.angle)),
      ),
    ),
    opacityDrops: letterFrames
      .flatMap((frame, index) =>
        index
          ? frame.flatMap((letter, i) =>
              letter.opacity + 0.001 < letterFrames[index - 1][i].opacity
                ? [
                    {
                      frame: index,
                      letter: i,
                      previous: letterFrames[index - 1][i].opacity,
                      next: letter.opacity,
                    },
                  ]
                : [],
            )
          : [],
      )
      .slice(0, 10),
  };
  assert.ok(
    measurements.kinetic.characters === 7 &&
      measurements.kinetic.maximumRotation > 80,
    "Each project letter unfolds from a 90-degree rotation",
  );
  checks.push("Each project letter unfolds from a 90-degree rotation");
  assert.ok(
    measurements.kinetic.staggerSpread > 10,
    "Neighboring letters unfold with a visible stagger",
  );
  checks.push("Neighboring letters unfold with a visible stagger");
  assert.ok(
    measurements.kinetic.elasticOvershoot < -1 &&
      measurements.kinetic.maximumStretch > 1.04,
    "Geometry stretches and overshoots before settling elastically",
  );
  checks.push("Geometry stretches and overshoots before settling elastically");
  assert.ok(
    letterFrames.every(
      (frame, index) =>
        !index ||
        frame.every(
          (letter, i) =>
            letter.opacity + 0.001 >= letterFrames[index - 1][i].opacity,
        ),
    ),
    "Letter opacity stays monotonic during the elastic movement",
  );
  checks.push("Letter opacity stays monotonic during the elastic movement");
  assert.ok(
    letterFrames
      .at(-1)
      .every(
        (letter) =>
          Math.abs(letter.angle) < 0.01 &&
          Math.abs(letter.scale - 1) < 0.001 &&
          letter.opacity > 0.99 &&
          letter.hint === "auto",
      ),
    "Letters settle without residual transforms or promoted layers",
  );
  checks.push("Letters settle without residual transforms or promoted layers");

  await click('.hero-actions a[href="#projects"]');
  await waitFor(
    `location.hash==='#projects' && Math.abs(document.querySelector('#projects').getBoundingClientRect().top-(document.querySelector('.site-nav').getBoundingClientRect().height+24))<4`,
  );
  await expect(
    "Project heading finishes its scroll animation",
    `[...document.querySelectorAll('#projects-title .kinetic-char')].every(el=>Number(getComputedStyle(el).opacity)>.98)`,
  );

  await evaluate(
    `document.querySelector('.project-image img').scrollIntoView({block:'center',behavior:'instant'});document.querySelector('.project-image img').loading='eager';document.querySelector('.project-image img').decode()`,
  );
  await pause(200);
  const baseline = await screenshot("project-native", true);
  await hoverImage();
  measurements.gpu = await evaluate(
    `(()=>{const c=document.querySelector('.is-liquid-active canvas');const gl=c?.getContext('webgl');return {present:!!c,error:gl?.getError(),pointerEvents:c?getComputedStyle(c).pointerEvents:null,contextLost:gl?.isContextLost(),opacity:document.querySelector('.project-image img').style.opacity}})()`,
  );
  assert.ok(
    measurements.gpu.present &&
      measurements.gpu.error === 0 &&
      measurements.gpu.pointerEvents === "none",
    JSON.stringify(measurements.gpu),
  );
  checks.push("Real WebGL shader renders without GPU errors");
  const wave = await screenshot("project-wave", true);
  assert.notEqual(
    wave,
    baseline,
    "Shader visibly changes the image under pointer motion",
  );
  checks.push("Shader visibly changes the image under pointer motion");
  await screenshot("projects-desktop-wave");
  const slow = await sweepImage(80);
  const fast = await sweepImage(12);
  measurements.liquid = { slow: slow.sample, fast: fast.sample };
  assert.ok(
    fast.sample.strength > slow.sample.strength * 1.3,
    "Fast gestures create stronger displacement than slow gestures",
  );
  checks.push("Fast gestures create stronger displacement than slow gestures");
  assert.ok(
    fast.sample.velocity[0] > 0.1 &&
      fast.sample.far[0] < fast.sample.mouse[0] - 0.005,
    "The fluid wake trails a rightward pointer gesture",
  );
  checks.push("The fluid wake trails a rightward pointer gesture");
  for (let step = 1; step <= 8; step++) {
    await send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: fast.rect.x + fast.distance - (fast.distance * step) / 4,
      y: fast.rect.y,
    });
    await pause(12);
  }
  measurements.liquid.reverse = await sampleLiquid();
  assert.ok(
    measurements.liquid.reverse.velocity[0] < -0.1,
    "Reversing the pointer reverses the fluid direction",
  );
  checks.push("Reversing the pointer reverses the fluid direction");
  await send("Input.dispatchMouseEvent", {
    type: "mouseMoved",
    x: fast.rect.x,
    y: fast.rect.y - 80,
  });
  for (let step = 1; step <= 8; step++) {
    await send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: fast.rect.x,
      y: fast.rect.y - 80 + step * 20,
    });
    await pause(12);
  }
  measurements.liquid.vertical = await sampleLiquid();
  assert.ok(
    measurements.liquid.vertical.velocity[1] < -0.1,
    "Vertical gestures preserve the cursor direction in texture coordinates",
  );
  checks.push(
    "Vertical gestures preserve the cursor direction in texture coordinates",
  );
  measurements.liquid.alpha = await evaluate(
    `(async()=>{const url=performance.getEntriesByType('resource').find(e=>/\\/gsap\\.js\\?/.test(e.name)).name;const {gsap}=await import(url);return new Promise(resolve=>{const probe=()=>{gsap.ticker.remove(probe);const c=document.querySelector('.is-liquid-active canvas'),gl=c.getContext('webgl'),p=gl.getParameter(gl.CURRENT_PROGRAM),location=gl.getUniformLocation(p,'uStrength'),strength=gl.getUniform(p,location);gl.uniform1f(location,0);gl.drawArrays(gl.TRIANGLES,0,3);const pixels=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);gl.uniform1f(location,strength);let clear=0,softWhite=0;for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]===0)clear++;if(pixels[i+3]>30&&pixels[i+3]<220&&Math.min(pixels[i],pixels[i+1],pixels[i+2])>240)softWhite++}resolve({clear,softWhite,pixels:c.width*c.height,error:gl.getError()})};gsap.ticker.add(probe)})})()`,
  );
  assert.ok(
    measurements.liquid.alpha.error === 0 &&
      measurements.liquid.alpha.clear >
        measurements.liquid.alpha.pixels * 0.3 &&
      measurements.liquid.alpha.softWhite > 10,
    "The GPU preserves transparent areas and soft white logo edges",
  );
  checks.push("The GPU preserves transparent areas and soft white logo edges");
  await send("Input.dispatchMouseEvent", {
    type: "mouseMoved",
    x: 1400,
    y: 900,
  });
  await waitFor(`!document.querySelector('.is-liquid-active')`);
  await expect(
    "Pointer leave restores native image and stops drawing",
    `getComputedStyle(document.querySelector('.project-image img')).opacity==='1' && document.querySelector('.project-image canvas').hidden`,
  );
  await hoverImage();
  await waitFor(`!document.querySelector('.is-liquid-active')`, 6000);
  checks.push("Idle pointer lets shader settle and stops drawing");
  await hoverImage();
  await click(".theme-toggle");
  await expect(
    "Shader follows light-theme image contrast",
    `getComputedStyle(document.querySelector('.project-image canvas')).filter===getComputedStyle(document.querySelector('.project-image img')).filter`,
  );
  await evaluate(
    `document.querySelector('.project-image canvas').getContext('webgl').getExtension('WEBGL_lose_context').loseContext()`,
  );
  await waitFor(`!document.querySelector('.is-liquid-active')`);
  await expect(
    "Losing a GPU context restores the native image",
    `getComputedStyle(document.querySelector('.project-image img')).opacity==='1'`,
  );
  const projectImages = await evaluate(
    `document.querySelectorAll('.project-image img').length`,
  );
  for (let index = 1; index < projectImages; index++) {
    await evaluate(
      `document.querySelectorAll('.project-image img')[${index}].scrollIntoView({block:'center',behavior:'instant'});document.querySelectorAll('.project-image img')[${index}].decode()`,
    );
    await pause(120);
    const point = await evaluate(
      `(()=>{const r=document.querySelectorAll('.project-image img')[${index}].getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`,
    );
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...point });
    await waitFor(
      `document.querySelectorAll('.project-image')[${index}].classList.contains('is-liquid-active')`,
    );
    await expect(
      `Project image ${index + 1}: WebGL fits the native image and retains its alternative text`,
      `(()=>{const host=document.querySelectorAll('.project-image')[${index}],img=host.querySelector('img'),canvas=host.querySelector('canvas'),a=img.getBoundingClientRect(),b=canvas.getBoundingClientRect();return canvas.getContext('webgl').getError()===0&&!!img.alt&&Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y),Math.abs(a.width-b.width),Math.abs(a.height-b.height))<1})()`,
    );
    await send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: 1400,
      y: 900,
    });
    await waitFor(`!document.querySelector('.is-liquid-active')`);
  }
  for (const language of ["en", "de", "ar", "fr"]) {
    await click(`.lang-switch [lang="${language}"]`);
    await pause(180);
    await expect(
      `Language ${language}: source and visual text remain synchronized`,
      `(()=>{const h=document.querySelector('#projects-title');return h.querySelector('.kinetic-source').textContent===h.querySelector('.kinetic-visual').textContent})()`,
    );
    await expect(
      `Language ${language}: no duplicate visual layers or horizontal overflow`,
      `document.querySelectorAll('#projects-title .kinetic-visual').length===1 && document.documentElement.scrollWidth<=innerWidth`,
    );
    if (language === "ar") {
      await expect(
        "Latin brand name keeps individual letters in the Arabic interface",
        `document.querySelectorAll('.hero-name .kinetic-char').length===11`,
      );
      await expect(
        "Arabic preserves connected letter shaping",
        `document.querySelectorAll('#projects-title .kinetic-char').length===0 && document.querySelectorAll('#projects-title .kinetic-word').length>0`,
      );
      await screenshot("projects-arabic");
    }
  }

  await reduced(true);
  await waitFor(
    `document.documentElement.dataset.motion==='reduced' && document.documentElement.dataset.scrollEngine==='lenis'`,
  );
  await expect(
    "Reduced motion removes spatial effects without hiding content",
    `!document.querySelector('.kinetic-visual, .liquid-image-canvas') && document.querySelector('#projects-title').textContent.trim().length>0 && getComputedStyle(document.querySelector('.tech-marquee-track')).animationName==='none'`,
  );
  const freshVisit = await send("Page.addScriptToEvaluateOnNewDocument", {
    source: "window.__freshMotionVisit=true",
  });
  await send("Page.reload", { ignoreCache: true });
  await waitFor(
    `window.__freshMotionVisit&&!!document.querySelector('.hero-name')&&document.documentElement.dataset.motion==='reduced'&&document.documentElement.dataset.scrollEngine==='lenis'`,
  );
  await send("Page.removeScriptToEvaluateOnNewDocument", {
    identifier: freshVisit.identifier,
  });
  await expect(
    "A fresh visit still respects reduced motion by default",
    `!document.querySelector('.motion-toggle,.kinetic-visual')&&document.documentElement.dataset.scrollEngine==='lenis'`,
  );
  await reduced(false);
  await waitFor(`document.documentElement.dataset.scrollEngine==='lenis'`);
  await click(".explore-link");
  await waitFor(
    `!!document.querySelector('.screenshot-wrapper') && !!document.querySelector('.project-header .kinetic-ready')`,
  );
  await expect(
    "Route navigation disposes old title and canvas layers",
    `!document.querySelector('.hero-name, .project-image, .liquid-image-canvas') && document.querySelectorAll('.kinetic-visual').length===1`,
  );
  await evaluate(
    `document.querySelector('.screenshot-wrapper').focus({preventScroll:true})`,
  );
  await key(" ", "Space", 32);
  await waitFor(`document.querySelector('dialog').open`);
  await expect(
    "Gallery locks the smooth scroller and focuses its close control",
    `document.documentElement.classList.contains('lenis-stopped') && document.activeElement.matches('.lightbox-close-btn')`,
  );
  const galleryPosition = await evaluate("scrollY");
  await send("Input.dispatchMouseEvent", {
    type: "mouseWheel",
    x: 100,
    y: 100,
    deltaX: 0,
    deltaY: 500,
  });
  await pause(300);
  assert.equal(
    await evaluate("scrollY"),
    galleryPosition,
    "Modal background stays fixed during wheel input",
  );
  checks.push("Modal background stays fixed during wheel input");
  const firstImage = await evaluate(
    `document.querySelector('.lightbox-image').src`,
  );
  await key("ArrowRight", "ArrowRight", 39);
  assert.notEqual(
    await evaluate(`document.querySelector('.lightbox-image').src`),
    firstImage,
  );
  checks.push("Gallery arrow-key navigation still works");
  await key("Escape", "Escape", 27);
  await expect(
    "Escape releases gallery scroll lock and restores keyboard focus",
    `!document.querySelector('dialog').open && !document.documentElement.classList.contains('lenis-stopped') && document.activeElement.matches('.screenshot-wrapper')`,
  );
  await click(".back-link");
  await waitFor(`!!document.querySelector('.hero-name.kinetic-ready')`);
  await expect(
    "Returning home has exactly one title clone per heading",
    `document.querySelectorAll('.hero-name .kinetic-visual').length===1 && document.querySelectorAll('#projects-title .kinetic-visual').length===1`,
  );

  for (const width of [1024, 768, 390, 320]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: width < 500,
    });
    await pause(200);
    await expect(
      `Responsive animated headings fit ${width}px`,
      `document.documentElement.scrollWidth<=innerWidth && document.querySelectorAll('.hero-name .kinetic-visual').length===1`,
    );
  }
  await click(".menu-toggle");
  await click('.nav-links a[href="#about"]');
  await waitFor(
    `document.querySelector('.menu-toggle').getAttribute('aria-expanded')==='false' && Math.abs(document.querySelector('#about').getBoundingClientRect().top-(document.querySelector('.site-nav').getBoundingClientRect().height+24))<4`,
  );
  checks.push("Mobile menu anchors settle below the collapsed sticky header");
  await send("Emulation.setTouchEmulationEnabled", {
    enabled: true,
    maxTouchPoints: 1,
  });
  await waitFor(`!matchMedia('(hover:hover) and (pointer:fine)').matches`);
  await expect(
    "Touch input does not allocate WebGL canvases",
    `!document.querySelector('.liquid-image-canvas')`,
  );
  await evaluate(`window.scrollTo({top:0,behavior:'instant'})`);
  await pause(120);
  await send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: 150, y: 650 }],
  });
  for (let step = 1; step <= 12; step++) {
    await send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: 150, y: 650 - step * 30 }],
    });
    await pause(20);
  }
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await pause(200);
  await expect("Native touch scrolling remains usable", "scrollY>100");
  await reduced(true);
  await evaluate(
    `document.querySelector('#top').scrollIntoView({behavior:'instant'})`,
  );
  await screenshot("home-mobile-reduced");
  await send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await reduced(false);

  const fallback = await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl'||type==='webgl2'?null:original.call(this,type,...args)}})()`,
  });
  await send("Page.navigate", { url: "http://127.0.0.1:4200" });
  await waitFor(
    `document.documentElement.dataset.scrollEngine==='lenis' && !!document.querySelector('.project-image img')`,
  );
  await evaluate(
    `document.querySelector('.project-image img').scrollIntoView({block:'center',behavior:'instant'})`,
  );
  await pause(250);
  const position = await evaluate(
    `(()=>{const r=document.querySelector('.project-image img').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`,
  );
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...position });
  await pause(700);
  await expect(
    "No-WebGL devices keep the original image and working project links",
    `!document.querySelector('.liquid-image-canvas') && getComputedStyle(document.querySelector('.project-image img')).opacity==='1' && !!document.querySelector('.explore-link[href]')`,
  );
  await send("Page.removeScriptToEvaluateOnNewDocument", {
    identifier: fallback.identifier,
  });
  assert.deepEqual(errors, [], "No browser runtime exceptions");
  checks.push("No browser runtime exceptions");
  await writeFile(
    `${output}/verification.json`,
    JSON.stringify({ passed: true, checks, measurements }, null, 2),
  );
  console.log(
    `${checks.length} motion checks passed. ${JSON.stringify(measurements)}`,
  );
} catch (error) {
  await screenshot("failure");
  console.error(
    await evaluate(
      `({url:location.href,motion:document.documentElement.dataset.motion,engine:document.documentElement.dataset.scrollEngine,canvas:document.querySelectorAll('canvas').length,scroll:scrollY,switch:document.querySelector('.motion-toggle')?.getAttribute('aria-checked'),marquee:document.querySelector('.tech-marquee-track')?getComputedStyle(document.querySelector('.tech-marquee-track')).animationName:null})`,
    ),
  );
  await writeFile(
    `${output}/verification.json`,
    JSON.stringify(
      { passed: false, checks, measurements, errors, error: error.message },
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
