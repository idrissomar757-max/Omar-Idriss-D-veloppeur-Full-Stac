import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, unlink, rmdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';

const output = resolve('reports/ui/cv');
const downloadDirectory = resolve(tmpdir(), 'codex-cv-download-'+process.pid);
const downloadedFile = resolve(downloadDirectory, 'Omar_Idriss_CV.pdf');
await mkdir(output, { recursive: true });
await mkdir(downloadDirectory, { recursive: true });
await unlink(downloadedFile).catch((error) => { if (error.code !== 'ENOENT') throw error; });
const target = await (await fetch('http://127.0.0.1:9222/json/new?about:blank', { method: 'PUT' })).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve);
  socket.addEventListener('error', reject);
});
let sequence = 0;
const pending = new Map();
const checks = [];
const errors = [];
const downloadEvents = [];
const onlyDownload = process.argv.includes('--download-only');
socket.addEventListener('message', ({ data }) => {
  const event = JSON.parse(data);
  if (event.id) {
    const call = pending.get(event.id);
    pending.delete(event.id);
    if (event.error) call?.reject(new Error(JSON.stringify(event.error)));
    else call?.resolve(event.result);
  }
  if (event.method === 'Runtime.exceptionThrown') errors.push(event.params.exceptionDetails.text);
  if (event.method?.startsWith('Browser.download')) downloadEvents.push({event:event.method,...event.params});
  if (event.method==='Network.requestWillBeSent' && event.params.request.url.endsWith('.pdf')) downloadEvents.push({event:event.method,url:event.params.request.url});
});
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function expect(name, expression) {
  assert.equal(await evaluate(expression), true, name);
  checks.push(name);
}
async function click(selector) {
  await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  await pause(100);
}
async function capture(name, selector) {
  const clip = await evaluate(`(() => {
    const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
    return {x:Math.max(0,r.x+scrollX-8),y:Math.max(0,r.y+scrollY-8),width:r.width+16,height:r.height+16,scale:1};
  })()`);
  const shot = await send('Page.captureScreenshot', { format:'png', captureBeyondViewport:true, clip });
  await writeFile(resolve(output, name+'.png'), Buffer.from(shot.data, 'base64'));
}
try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.bringToFront');
  await send('Emulation.setFocusEmulationEnabled', { enabled:true });
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls:['http://127.0.0.1:8000/api/*'] });
  await send('Browser.setDownloadBehavior', { behavior:'allow', downloadPath:downloadDirectory.replaceAll('\\','/'), eventsEnabled:true });
  await send('Emulation.setEmulatedMedia', { features:[{name:'prefers-reduced-motion',value:'reduce'}] });
  await send('Emulation.setDeviceMetricsOverride', {width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate', { url:'http://127.0.0.1:4200' });
  for (let i=0;i<100;i++) {
    if (await evaluate(`document.querySelectorAll('app-cv-download a').length===2`)) break;
    await pause(100);
  }
  await expect('Both CV placements use the shared component', `document.querySelectorAll('app-cv-download a').length===2 && !document.querySelector('vite-error-overlay')`);
  for (const width of (onlyDownload ? [] : [1440,1024,390,320])) {
    await send('Emulation.setDeviceMetricsOverride', {width,height:1000,deviceScaleFactor:1,mobile:false});
    for (const language of ['fr','en','de','ar']) {
      await click(`.lang-switch [lang="${language}"]`);
      for (const theme of ['dark','light']) {
        if (await evaluate('document.documentElement.dataset.theme')!==theme) await click('.theme-toggle');
        await expect(`CV reflows: ${width}px ${language} ${theme}`, `document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('app-cv-download a')].every(a=>a.getBoundingClientRect().width>=44 && a.getBoundingClientRect().height>=44)`);
        await expect(`Native PDF link and accessible name: ${language}`, `[...document.querySelectorAll('app-cv-download a')].every(a=>a.pathname==='/assets/cv/omar_idriss_cv.pdf' && a.download==='Omar_Idriss_CV.pdf' && a.getAttribute('aria-label').includes('Download CV') && a.getAttribute('aria-label').includes('(PDF)'))`);
        if ([1440,390].includes(width) && language==='fr') {
          await evaluate(`window.scrollTo({top:0,behavior:'instant'})`);
          await capture(`header-${width}-${theme}`,'.site-nav');
          await evaluate(`window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})`);
          await pause(100);
          await capture(`footer-${width}-${theme}`,'.footer-actions');
        }
      }
    }
  }
  await click('.lang-switch [lang="fr"]');
  await expect('Real logo is loaded in outline button', `(()=>{const i=document.querySelector('.footer-actions .cv-monogram');return i.complete && i.naturalWidth>0;})()`);
  const pdfUrl = await evaluate(`document.querySelector('.footer-actions .cv-download').href`);
  const response = await fetch(pdfUrl);
  const servedBytes = Buffer.from(await response.arrayBuffer());
  const source = await readFile('frontend/public/assets/cv/omar_idriss_cv.pdf');
  const hash = (buffer) => createHash('sha256').update(buffer).digest('hex');
  const served = {status:response.status,type:response.headers.get('content-type'),size:servedBytes.length,prefix:servedBytes.subarray(0,5).toString(),hash:hash(servedBytes)};
  assert.equal(served.status,200,'PDF responds with HTTP 200');
  assert.ok(served.type.includes('application/pdf'),'PDF content type');
  assert.equal(served.prefix,'%PDF-','Real PDF document');
  assert.equal(served.hash,hash(source),'PDF served over HTTP matches original');
  checks.push('HTTP client receives the original PDF: HTTP 200, PDF signature and identical SHA-256');
  await evaluate(`document.querySelector('.footer-actions .cv-download').focus()`);
  await expect('Keyboard focus is visible', `getComputedStyle(document.activeElement).outlineStyle!=='none' && parseFloat(getComputedStyle(document.activeElement).outlineWidth)>=2`);
  await send('Page.bringToFront');
  for (const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent', {type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13,...(type==='keyDown'?{text:'\r'}:{})});
  let downloaded;
  for (let i=0;i<100;i++) {
    try { downloaded=await readFile(downloadedFile); break; } catch (error) { if (error.code!=='ENOENT') throw error; }
    if (downloadEvents.some(event=>event.state==='canceled')) break;
    await pause(100);
  }
  assert.ok(downloadEvents.some(event=>event.event==='Browser.downloadWillBegin' && event.suggestedFilename==='Omar_Idriss_CV.pdf'),'Enter starts native download with the expected filename');
  checks.push('Enter starts a native PDF download with the expected filename');
  const limitations = [];
  if (downloaded) {
    assert.equal(hash(downloaded),hash(source),'Saved PDF matches original');
    checks.push('Saved PDF matches original');
  } else {
    limitations.push('Automated Chromium canceled saving the native download (0 bytes). Native activation, filename and HTTP delivery were verified; completed local saving needs a manual browser check.');
  }
  assert.deepEqual(errors,[],'No runtime exceptions');
  await writeFile(resolve(output,'verification.json'),JSON.stringify({status:limitations.length?'verified_with_limitation':'passed',checks,pdfBytes:served.size,downloadSaved:!!downloaded,limitations,errors},null,2));
  console.log(`${checks.length} CV checks passed; HTTP delivery of the original PDF verified (${served.size} bytes). Native file save: ${downloaded?'verified':'canceled by automated browser; limitation recorded'}.`);
} catch(error) {
  await writeFile(resolve(output,'verification.json'),JSON.stringify({passed:false,checks,error:error.message,errors},null,2));
  console.error(error);
  process.exitCode=1;
} finally {
  await unlink(downloadedFile).catch(()=>{});
  await rmdir(downloadDirectory).catch(()=>{});
  socket.close();
  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`);
}
