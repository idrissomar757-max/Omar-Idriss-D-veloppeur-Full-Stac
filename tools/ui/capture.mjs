import { mkdir, writeFile } from 'node:fs/promises';

const label = process.argv[2] || 'after';
const directory = `reports/ui/${label}`;
await mkdir(directory, { recursive: true });
const target = await (await fetch('http://127.0.0.1:9222/json/new?about:blank', { method: 'PUT' })).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve);
  socket.addEventListener('error', reject);
});
let sequence = 0;
const pending = new Map();
socket.addEventListener('message', ({ data }) => {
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
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result.value;
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
// Exercise the portfolio's existing local fallback without depending on an API server.
await send('Network.setBlockedURLs', { urls: ['http://127.0.0.1:8000/api/*'] });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
const results = [];
for (const width of [1440, 390]) {
  await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:4200' });
  await pause(3500);
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') await evaluate(`document.querySelector('.theme-toggle').click()`);
    await pause(250);
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await writeFile(`${directory}/home-${width}-${theme}.png`, Buffer.from(shot.data, 'base64'));
    results.push(await evaluate(`({width:innerWidth,theme:document.documentElement.dataset.theme,overflow:document.documentElement.scrollWidth>innerWidth,title:document.title,navVisible:getComputedStyle(document.querySelector('.nav-links')).display!=='none'})`));
  }
  const link = await evaluate(`document.querySelector('.explore-link')?.href`);
  if (link) {
    await send('Page.navigate', { url: link });
    await pause(2500);
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await writeFile(`${directory}/project-${width}.png`, Buffer.from(shot.data, 'base64'));
    results.push(await evaluate(`({width:innerWidth,page:'project',overflow:document.documentElement.scrollWidth>innerWidth,title:document.title})`));
  }
}
await writeFile(`${directory}/capture.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
socket.close();
await fetch(`http://127.0.0.1:9222/json/close/${target.id}`);
