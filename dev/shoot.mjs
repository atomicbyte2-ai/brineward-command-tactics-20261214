// Take the four entry screenshots as real renders of the game in headless
// Chromium over the DevTools protocol: exact 1280x800 viewport, wait for
// window.__shotReady, capture JPEG quality 80 straight from the browser.
// Usage: node serve.ts --port 8901 & node dev/shoot.mjs [port]

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const workdir = join(repo, '..');
const chromePath = '/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome';
const port = process.argv[2] || '8901';
const debugPort = 9334;
const shots = JSON.parse(readFileSync(join(repo, 'shots.json'), 'utf8'));

const chrome = spawn(chromePath, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  '--force-device-scale-factor=1', '--window-size=1280,800',
  `--remote-debugging-port=${debugPort}`,
  `--user-data-dir=${join(workdir, 'chrome-profile')}`,
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${debugPort}/json`);
      const tabs = await res.json();
      const tab = tabs.find((t) => t.type === 'page');
      if (tab) return new WebSocket(tab.webSocketDebuggerUrl);
    } catch { /* chrome not up yet */ }
    await sleep(200);
  }
  throw new Error('chrome devtools never came up');
}

const ws = await connect();
await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
let nextId = 1;
const pending = new Map();
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
});
function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve) => pending.set(id, resolve));
}

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width: 1280, height: 800, deviceScaleFactor: 1, mobile: false,
});

for (const shot of shots) {
  const url = `http://127.0.0.1:${port}/${shot.query}`;
  await send('Page.navigate', { url });
  let ready = false;
  for (let i = 0; i < 60 && !ready; i++) {
    await sleep(200);
    const res = await send('Runtime.evaluate', {
      expression: 'window.__shotReady === true', returnByValue: true,
    });
    ready = Boolean(res.result && res.result.result && res.result.result.value);
  }
  if (!ready) {
    console.error(`shot never became ready: ${shot.name} (${url})`);
    chrome.kill();
    process.exit(1);
  }
  await sleep(350); // let unit render positions settle on their tiles
  const capture = await send('Page.captureScreenshot', {
    format: 'jpeg', quality: 80, captureBeyondViewport: false,
  });
  const data = capture.result && capture.result.data;
  if (!data) {
    console.error(`capture failed: ${shot.name}`, JSON.stringify(capture).slice(0, 400));
    chrome.kill();
    process.exit(1);
  }
  writeFileSync(join(repo, 'screenshots', shot.name), Buffer.from(data, 'base64'));
  console.log(`shot ${shot.name} from ${shot.query}`);
}
chrome.kill();
