import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const output = "reports/ui/transparent";
await mkdir(output, { recursive: true });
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
const checks = [];
socket.addEventListener('close', () => {
  for (const call of pending.values()) call.reject(new Error('Verification browser closed unexpectedly'));
  pending.clear();
});
socket.addEventListener("message", ({ data }) => {
  const event = JSON.parse(data);
  if (!event.id) return;
  const call = pending.get(event.id);
  pending.delete(event.id);
  if (event.error) call.reject(new Error(JSON.stringify(event.error)));
  else call.resolve(event.result);
});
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
function check(name, result) {
  assert.equal(result, true, name);
  checks.push(name);
}
async function ready(selector) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`))
      return;
    await pause(100);
  }
  throw new Error(`Timed out: ${selector}`);
}
async function screenshot(name) {
  if (process.env.QA_CAPTURE === '0') return;
  await pause(200);
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: false,
  });
  await writeFile(`${output}/${name}.png`, Buffer.from(shot.data, "base64"));
}
async function imagePixelsExpression(paths) {
  return evaluate(`Promise.all(${JSON.stringify(paths)}.map(async path => {
    const image = new Image(); image.src=path; await image.decode();
    const canvas=document.createElement('canvas'); canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    const context=canvas.getContext('2d');context.drawImage(image,0,0);
    const data=context.getImageData(0,0,canvas.width,canvas.height).data;
    let transparent=0,partial=0;
    for(let index=3;index<data.length;index+=4){if(data[index]===0)transparent++;else if(data[index]<255)partial++;}
    return {path,width:canvas.width,height:canvas.height,transparentFraction:transparent/(data.length/4),partialFraction:partial/(data.length/4),upperCorners:[data[3],data[(canvas.width-1)*4+3]]};
  }))`);
}

try {
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Network.setBlockedURLs", {
    urls: ["http://127.0.0.1:8000/api/*"],
  });
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  await send("Page.navigate", { url: "http://127.0.0.1:4200" });
  await ready(".identity-stage");
  const alpha = await imagePixelsExpression([
    "/assets/brand/monogram-512.png",
    "/assets/eds-logo.png",
    "/assets/omar-professional.png",
    "/assets/omar-casual.png",
    "/assets/omar-idriss-portrait.png",
    ...["clubify", "dinecraft", "drivana", "matchup", "scolaria"].map(
      (name) => `/assets/projects/${name}-main.png`,
    ),
  ]);
  for (const asset of alpha) {
    check(
      `${asset.path}: real transparent background`,
      asset.transparentFraction > 0.05 &&
        asset.upperCorners.every((value) => value === 0),
    );
  }

  const original = (
    await readFile("design/source-images/projects/drivana-main.png")
  ).toString("base64");
  const roundTrip = await evaluate(`(async()=>{
    const paths=['data:image/png;base64,${original}','/assets/projects/drivana-main.png'];
    const images=await Promise.all(paths.map(async path=>{const image=new Image();image.src=path;await image.decode();return image;}));
    const pixels=images.map((image,index)=>{const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const context=canvas.getContext('2d');if(index){context.fillStyle='#222222';context.fillRect(0,0,canvas.width,canvas.height);}context.drawImage(image,0,0);return context.getImageData(0,0,canvas.width,canvas.height).data;});
    let maximumDifference=0;
    for(let index=0;index<pixels[0].length;index++)maximumDifference=Math.max(maximumDifference,Math.abs(pixels[0][index]-pixels[1][index]));
    return {maximumDifference};
  })()`);
  check(
    "DRIVANA preserves original artwork when composited onto original matte",
    roundTrip.maximumDifference <= 1,
  );
  const changedProjectAssets = execFileSync(
    "git",
    ["diff", "--name-only", "--", "frontend/public/assets/projects"],
    { encoding: "utf8" },
  )
    .trim()
    .split(/\r?\n/)
    .filter(Boolean);
  check(
    "Tracked project screenshots and scene covers are unchanged",
    changedProjectAssets.every((path) =>
      /\/(clubify|drivana)-main\.png$/.test(path),
    ),
  );

  const layouts = [];
  for (const width of [1440, 390]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false,
    });
    for (const theme of ["dark", "light"]) {
      await send("Page.navigate", { url: "http://127.0.0.1:4200" });
      await ready(".explore-link");
      if (theme === "light")
        await evaluate(`document.querySelector('.theme-toggle').click()`);
      await evaluate(
        `document.querySelectorAll('img[loading="lazy"]').forEach(image=>image.loading='eager')`,
      );
      await evaluate(
        `Promise.all(Array.from(document.images).map(image=>image.decode().catch(()=>{})))`,
      );
      const state = await evaluate(
        `({width:innerWidth,theme:document.documentElement.dataset.theme,overflow:document.documentElement.scrollWidth>innerWidth,brokenImages:Array.from(document.images).filter(image=>!image.complete||!image.naturalWidth).map(image=>image.src),heroBackground:getComputedStyle(document.querySelector('.identity-stage')).backgroundColor,opaquePortraits:!!document.querySelector('img[src$="omar-professional.jpg"],img[src$="omar-casual.jpg"]')})`,
      );
      layouts.push(state);
      check(
        `Home ${width}/${theme}: images loaded, transparent hero, no overflow`,
        !state.overflow &&
          !state.brokenImages.length &&
          state.heroBackground === "rgba(0, 0, 0, 0)" &&
          !state.opaquePortraits,
      );
      check(
        `Home ${width}/${theme}: portrait keeps its intended display proportions`,
        await evaluate(
          `(()=>{const image=document.querySelector('.about-image-frame img').getBoundingClientRect();return Math.abs(image.height/image.width-1.25)<0.02})()`,
        ),
      );
      await screenshot(`home-${width}-${theme}`);
      for (const section of ["about", "projects"]) {
        await evaluate(
          `document.getElementById('${section}').scrollIntoView()`,
        );
        await screenshot(`${section}-${width}-${theme}`);
      }
      if (width === 1440) {
        await evaluate(
          `document.querySelector('.journey-logo').scrollIntoView({block:'center'})`,
        );
        await screenshot(`experience-${theme}`);
      }
    }
  }

  const covers = [];
  for (const slug of [
    "clubify",
    "dinecraft",
    "drivana",
    "matchup",
    "scolaria",
    "cafe-nord",
    "platform-adventure",
  ]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send("Page.navigate", {
      url: `http://127.0.0.1:4200/projects/${slug}`,
    });
    await ready(".cover-image-container img");
    await evaluate(
      `document.querySelector('.cover-image-container img').decode()`,
    );
    for (const theme of ["dark", "light"]) {
      if (theme === "light")
        await evaluate(`document.querySelector('.theme-toggle').click()`);
      const state = await evaluate(
        `(()=>{const container=document.querySelector('.cover-image-container');const image=container.querySelector('img');return {slug:${JSON.stringify(slug)},theme:document.documentElement.dataset.theme,logo:container.classList.contains('logo-cover'),background:getComputedStyle(container).backgroundColor,filter:getComputedStyle(image).filter,src:image.getAttribute('src'),loaded:!!image.naturalWidth,overflow:document.documentElement.scrollWidth>innerWidth}})()`,
      );
      covers.push(state);
      check(
        `${slug}/${theme}: cover loads without overflow or opaque backdrop`,
        state.loaded &&
          !state.overflow &&
          state.background === "rgba(0, 0, 0, 0)",
      );
      check(
        `${slug}/${theme}: correct logo/scene presentation`,
        state.logo === !["cafe-nord", "platform-adventure"].includes(slug),
      );
      if (theme === "light" && ["drivana", "matchup"].includes(slug))
        check(
          `${slug}: white artwork contrast on light theme`,
          state.filter !== "none",
        );
      await screenshot(`${slug}-${theme}`);
    }
  }
  await writeFile(
    `${output}/verification.json`,
    JSON.stringify({ checks, alpha, roundTrip, layouts, covers, captures: process.env.QA_CAPTURE !== '0' }, null, 2),
  );
  console.log(
    `${checks.length} checks passed. Asset alpha, DRIVANA pixel preservation, desktop/mobile and both themes verified.`,
  );
} catch (error) {
  await writeFile(
    `${output}/verification.json`,
    JSON.stringify({ passed: false, checks, error: error.message }, null, 2),
  );
  throw error;
} finally {
  socket.close();
  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`).catch(() => {});
}
