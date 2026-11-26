import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const output = 'reports/ui/final';
await mkdir(output, { recursive: true });
const target = await (await fetch('http://127.0.0.1:9222/json/new?about:blank', { method: 'PUT' })).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve);
  socket.addEventListener('error', reject);
});
let sequence = 0;
let messageRequests = 0;
const pending = new Map();
const heldMessages = [];
const errors = [];
const checks = [];
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
function fulfill(requestId, responseCode, value) {
  return send('Fetch.fulfillRequest', {
    requestId, responseCode,
    responseHeaders: [
      { name: 'Content-Type', value: 'application/json' },
      { name: 'Access-Control-Allow-Origin', value: '*' },
      { name: 'Access-Control-Allow-Headers', value: '*' },
      { name: 'Access-Control-Allow-Methods', value: 'GET, POST, OPTIONS' },
    ],
    body: Buffer.from(JSON.stringify(value)).toString('base64'),
  });
}
socket.addEventListener('message', ({ data }) => {
  const event = JSON.parse(data);
  if (event.id) {
    const call = pending.get(event.id);
    pending.delete(event.id);
    if (event.error) call?.reject(new Error(JSON.stringify(event.error)));
    else call?.resolve(event.result);
  }
  if (event.method === 'Runtime.exceptionThrown') errors.push(event.params.exceptionDetails.text);
  if (event.method === 'Fetch.requestPaused') {
    const { requestId, request } = event.params;
    if (request.method === 'POST' && request.url.endsWith('/messages')) {
      messageRequests++;
      heldMessages.push(requestId);
    } else {
      fulfill(requestId, 200, request.url.includes('/by-slug/') ? null : []).catch((error) => errors.push(error.message));
    }
  }
});
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
async function expect(name, expression) {
  assert.equal(await evaluate(expression), true, name);
  checks.push(name);
}
async function ready(selector) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)) return;
    await pause(100);
  }
  throw new Error(`Timed out waiting for ${selector}`);
}
async function click(selector) {
  await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  await pause(120);
}
async function key(key, code, keyCode, shift = false) {
  for (const type of ['keyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode, modifiers: shift ? 8 : 0,
      ...(type === 'keyDown' && ['Enter', ' '].includes(key) ? {text: key === 'Enter' ? '\r' : ' '} : {}) });
  }
  await pause(80);
}
async function screenshot(name) {
  await pause(200);
  assert.equal(await evaluate(`!!document.querySelector('vite-error-overlay')`), false, 'No development error overlay');
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await writeFile(`${output}/${name}.png`, Buffer.from(shot.data, 'base64'));
}
async function fillContact() {
  await evaluate(`(() => {
    const values = {name:'UI verification',email:'ui@example.test',subject:'Portfolio interface verification',message:'This message is intercepted locally and is never sent.'};
    for (const [name,value] of Object.entries(values)) {
      const input = document.querySelector('#contact-'+name);
      input.value=value;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    }
  })()`);
  await pause(100);
}

try {
  await send('Page.enable');
  await send('Page.bringToFront');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Runtime.enable');
  await send('Fetch.enable', { patterns: [{ urlPattern: 'http://127.0.0.1:8000/api/*' }] });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:4200' });
  await ready('.explore-link');
  await pause(600);
  for (const width of [1440, 1024, 768, 390, 320]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false });
    for (const language of ['fr', 'de', 'ar']) {
      await click(`.lang-switch [lang="${language}"]`);
      for (const theme of ['dark', 'light']) {
        if (await evaluate('document.documentElement.dataset.theme') !== theme) await click('.theme-toggle');
        await expect(`No horizontal overflow: ${width}px ${language} ${theme}`, 'document.documentElement.scrollWidth <= innerWidth');
        await expect(`Language metadata: ${language}`, `document.documentElement.lang === '${language}' && document.documentElement.dir === '${language === 'ar' ? 'rtl' : 'ltr'}'`);
        if ([1440, 390].includes(width) && language === 'fr') await screenshot(`home-${width}-${theme}`);
      }
    }
  }
  await click('.lang-switch [lang="fr"]');
  await click('.theme-toggle');
  await expect('Brand assets loaded', `[...document.querySelectorAll('app-brand img')].every(image=>image.complete && image.naturalWidth>0 && image.src.includes('/assets/brand/'))`);
  await expect('Native cursor available', `getComputedStyle(document.body).cursor!=='none' && !document.querySelector('.custom-cursor')`);
  await expect('Reduced motion keeps the translated role readable', `document.querySelector('.typing-role').textContent==='Développeur Full-Stack' && getComputedStyle(document.querySelector('.tech-marquee-track')).animationName==='none'`);
  await evaluate(`document.querySelector('.menu-toggle').focus()`);
  await expect('Menu button receives keyboard focus', `document.activeElement.matches('.menu-toggle')`);
  await key('Enter', 'Enter', 13);
  await expect('Menu opens with keyboard', `document.querySelector('.menu-toggle').getAttribute('aria-expanded')==='true' && getComputedStyle(document.querySelector('.nav-links')).display!=='none'`);
  await screenshot('mobile-menu');
  await evaluate(`document.querySelector('.nav-links a').focus()`);
  await key('Escape', 'Escape', 27);
  await expect('Escape closes menu and restores focus', `document.querySelector('.menu-toggle').getAttribute('aria-expanded')==='false' && document.activeElement.matches('.menu-toggle')`);
  await evaluate(`document.querySelector('#contact').scrollIntoView()`);
  await click('#contact-submit');
  await expect('Invalid contact focuses first field', `document.activeElement.id==='contact-name' && document.querySelectorAll('.contact-form [aria-invalid="true"]').length===4`);
  await fillContact();
  await click('#contact-submit');
  await click('#contact-submit');
  await expect('Sending is disabled and duplicate submits are blocked', `document.querySelector('#contact-submit').disabled && document.querySelector('.contact-form').getAttribute('aria-busy')==='true'`);
  assert.equal(messageRequests, 1, 'Only one message request');
  await fulfill(heldMessages.shift(), 201, { id: 1 });
  await pause(200);
  await expect('Success announced and fields reset', `document.querySelector('.form-status').textContent.includes('Message envoyé') && document.querySelector('#contact-name').value===''`);
  await fillContact();
  await click('#contact-submit');
  await fulfill(heldMessages.shift(), 503, { message: 'Simulated failure' });
  await pause(200);
  await expect('Failure retains draft and offers email recovery', `document.querySelector('#contact-name').value==='UI verification' && document.querySelector('.form-status a').href.includes('mailto:') && !document.querySelector('#contact-submit').disabled`);
  await evaluate(`document.querySelector('.form-status').scrollIntoView({block:'center'})`);
  await screenshot('contact-error-mobile');
  await click('.explore-link');
  await ready('.screenshot-wrapper');
  await expect('Project navigation retains brand and theme', `!!document.querySelector('app-brand') && document.title.includes('Portfolio') && document.documentElement.dataset.theme==='dark'`);
  await expect('Project fits 320px', 'document.documentElement.scrollWidth <= innerWidth');
  await screenshot('project-mobile');
  await evaluate(`document.querySelector('.screenshot-wrapper').focus()`);
  await key(' ', 'Space', 32);
  await expect('Space opens native modal and places focus', `document.querySelector('dialog').matches(':modal') && document.activeElement.matches('.lightbox-close-btn')`);
  const firstImage = await evaluate(`document.querySelector('.lightbox-image').src`);
  await key('ArrowRight', 'ArrowRight', 39);
  assert.notEqual(await evaluate(`document.querySelector('.lightbox-image').src`), firstImage, 'Arrow key changes gallery image');
  checks.push('Arrow keys change gallery images');
  for (let i = 0; i < 5; i++) {
    await key('Tab', 'Tab', 9);
    // Native dialogs may include the browser toolbar in tab order; the page behind
    // the modal must remain inert in either case.
    await expect('Tab cannot reach page behind modal', `document.querySelector('dialog').contains(document.activeElement) || (document.activeElement===document.body && !document.hasFocus())`);
  }
  await screenshot('gallery-mobile');
  await key('Escape', 'Escape', 27);
  await expect('Closing gallery restores trigger and document scrolling', `!document.querySelector('dialog').open && document.activeElement.matches('.screenshot-wrapper') && document.body.style.overflow!=='hidden'`);
  await send('Page.navigate', { url: 'http://127.0.0.1:4200/projects/ui-missing' });
  await ready('.not-found');
  await expect('Unknown project has a branded recovery', `!!document.querySelector('.not-found a') && document.title.includes('introuvable') && !!document.querySelector('app-brand')`);
  assert.deepEqual(errors, [], 'No browser runtime exceptions');
  checks.push('No browser runtime exceptions');
  await writeFile(`${output}/verification.json`, JSON.stringify({ passed: true, checks, messageRequests, errors, api: 'All API responses simulated locally; no message sent.' }, null, 2));
  console.log(`${checks.length} browser checks passed. Two local mock message requests; no external message sent.`);
} catch (error) {
  console.error(await evaluate(`({focus:document.activeElement.tagName+'.'+document.activeElement.className,hasFocus:document.hasFocus(),menuExpanded:document.querySelector('.menu-toggle')?.getAttribute('aria-expanded'),nav:document.querySelector('.nav-links')?.className})`));
  await writeFile(`${output}/verification.json`, JSON.stringify({ passed: false, checks, error: error.message, errors }, null, 2));
  console.error(error);
  process.exitCode = 1;
} finally {
  socket.close();
  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`);
}
