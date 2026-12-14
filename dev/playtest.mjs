// Browser playtest over the DevTools protocol: loads the real game, plays a
// whole mission with scripted clicks and keys (select, move, preview,
// attack, abilities, end turn, enemy phase), opens board and results, and
// fails on any console error. Usage: node serve.ts --port 8901 &
// node dev/playtest.mjs [port]

import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const workdir = join(here, '..', '..');
const chromePath = '/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome';
const port = process.argv[2] || '8901';
const debugPort = 9333;

const chrome = spawn(chromePath, [
  '--headless=new', '--no-sandbox', '--disable-gpu',
  '--window-size=1280,800',
  `--remote-debugging-port=${debugPort}`,
  `--user-data-dir=${join(workdir, 'chrome-profile')}`,
  `http://127.0.0.1:${port}/?mission=0&seed=42`,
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
const consoleErrors = [];
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(msg.params.exceptionDetails.text);
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push(msg.params.args.map((a) => a.value || a.description).join(' '));
  }
});
function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve) => pending.set(id, resolve));
}
await send('Runtime.enable');
await sleep(1200);

const script = `(async () => {
  const api = window.__brineward;
  const out = { steps: [] };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  api.startMission(0, 42);
  out.steps.push('mission started: ' + api.state.mission.name);
  // Anchor shield wall through the ability plate click.
  api.selectKind('anchor');
  api.clickPoint(900, 398);
  out.steps.push('shield wall log: ' + api.state.log[api.state.log.length - 1]);
  // Play greedily with real tile clicks until the mission ends.
  for (let round = 0; round < 16 && !api.state.result; round++) {
    for (const unit of api.state.units.filter((u) => u.alive && u.side === 'player' && !u.acted)) {
      if (api.state.result) break;
      api.selectKind(unit.kind);
      const foes = api.state.units.filter((u) => u.alive && u.side === 'enemy');
      if (!foes.length) break;
      const inRange = foes.find((f) => Math.abs(f.x - unit.x) + Math.abs(f.y - unit.y) <= unit.range);
      if (!inRange && api.ui.moveTiles) {
        let best = null;
        for (const node of api.ui.moveTiles.values()) {
          const d = Math.min(...foes.map((f) => Math.abs(f.x - node.x) + Math.abs(f.y - node.y)));
          if (!best || d < best.d) best = { d, node };
        }
        if (best) api.clickTile({ x: best.node.x, y: best.node.y });
      }
      const target = api.state.units.find((u) => u.alive && u.side === 'enemy'
        && Math.abs(u.x - unit.x) + Math.abs(u.y - unit.y) <= unit.range);
      if (target && !unit.acted) {
        api.clickTile({ x: target.x, y: target.y }); // preview + attack click
      } else if (!unit.acted) {
        api.clickPoint(725, 736); // WAIT button
      }
      await sleep(30);
    }
    if (api.state.result) break;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD', key: 'd' }));
    out.dangerOn = api.ui.danger;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' }));
    for (let i = 0; i < 80 && api.state.phase === 'enemy'; i++) await sleep(200);
    out.steps.push('after enemy phase: turn ' + api.state.turn + ' phase ' + api.state.phase);
  }
  out.result = api.state.result;
  out.turn = api.state.turn;
  out.stats = api.state.stats;
  out.logTail = api.state.log.slice(-6);
  await sleep(1400);
  out.screenAfterResult = api.ui.screen;
  api.ui.screen = 'board';
  await sleep(300);
  out.boardScreen = api.ui.screen;
  return out;
})()`;

const evaluated = await send('Runtime.evaluate', {
  expression: script, awaitPromise: true, returnByValue: true, timeout: 60000,
});
const result = evaluated.result && evaluated.result.result;
if (!result || evaluated.result.exceptionDetails) {
  console.error('playtest evaluation failed', JSON.stringify(evaluated.result, null, 2));
  chrome.kill();
  process.exit(1);
}
console.log(JSON.stringify(result.value, null, 2));
console.log('console errors:', consoleErrors.length ? consoleErrors : 'none');
chrome.kill();
if (consoleErrors.length || !result.value.result) process.exit(1);
