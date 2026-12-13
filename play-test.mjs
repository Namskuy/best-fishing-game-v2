// Play-test Reedlight Lake II with real CDP mouse/keyboard events in
// headless Chrome: start, charge-cast, wait for the bite, hook, fight with
// tension management, keep the catch, open shop/journal, switch spot and
// bait, run the day out, restart. Fails loudly on any page error.
import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('.', import.meta.url));
const GAME = join(REPO, 'game');
const CHROME = `${process.env.HOME}/.cache/puppeteer/chrome/linux-158.0.8127.88/chrome-linux64/chrome`;
const PORT = 8152, DEBUG_PORT = 9232;
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = '') => { results.push([name, ok, detail]); console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${detail}`); };

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = join(GAME, path === '/' ? 'index.html' : path);
  try { await stat(file); } catch { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${DEBUG_PORT}`, '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });

let ws;
try {
  let targets;
  for (let i = 0; i < 40; i++) {
    await sleep(400);
    try { targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json`)).json(); if (targets?.length) break; } catch { /* retry */ }
  }
  ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(); const pageErrors = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') pageErrors.push(JSON.stringify(msg.params.exceptionDetails?.exception?.description || msg.params).slice(0, 300));
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const mid = ++id; pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    return r.result?.result?.value;
  };
  const mouse = (type, x = 700, y = 450) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  const key = async (k) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, text: k.length === 1 ? k : undefined });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k });
  };
  const waitPhase = async (phases, timeoutMs) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      const p = await ev('window.__game.G.phase');
      if (phases.includes(p)) return p;
      await sleep(120);
    }
    return await ev('window.__game.G.phase');
  };

  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html?seed=11` });
  await sleep(1200);
  check('boot title', (await ev('window.__game.G.screen')) === 'title');
  await mouse('mousePressed', 316, 352); await mouse('mouseReleased', 316, 352);
  await sleep(300);
  check('click starts day', (await ev('window.__game.G.screen')) === 'play');

  let landed = false;
  for (let attempt = 0; attempt < 4 && !landed; attempt++) {
    await mouse('mousePressed'); await sleep(950); await mouse('mouseReleased');
    const p1 = await waitPhase(['waiting', 'nibble', 'bite'], 4000);
    check(`cast ${attempt + 1} lands`, ['waiting', 'nibble', 'bite'].includes(p1), p1);
    const p2 = await waitPhase(['bite', 'idle'], 16000);
    if (p2 !== 'bite') { check('bite arrives', false, p2); continue; }
    check('bite arrives', true);
    await mouse('mousePressed'); await mouse('mouseReleased');
    await sleep(200);
    check('hook starts fight', (await ev('window.__game.G.phase')) === 'fight');
    // Fight: hold to reel, ease off above tension 82.
    let maxTension = 0, holding = false;
    const t0 = Date.now();
    while (Date.now() - t0 < 45000) {
      const st = await ev('({phase: window.__game.G.phase, tension: window.__game.G.fight ? window.__game.G.fight.tension : 0})');
      if (st.phase !== 'fight') break;
      maxTension = Math.max(maxTension, st.tension);
      if (st.tension < 74 && !holding) { await mouse('mousePressed'); holding = true; }
      if (st.tension > 84 && holding) { await mouse('mouseReleased'); holding = false; }
      await sleep(140);
    }
    if (holding) await mouse('mouseReleased');
    const phase = await ev('window.__game.G.phase');
    check('fight resolves', ['caught', 'idle'].includes(phase), `${phase} maxTension=${Math.round(maxTension)}`);
    if (phase === 'caught') {
      landed = true;
      const before = await ev('window.__game.G.coins');
      await key('k'); await sleep(300);
      const after = await ev('({coins: window.__game.G.coins, caught: window.__game.G.caught, log: window.__game.G.log.length})');
      check('keep pays + logs', after.coins > before && after.caught >= 1 && after.log >= 1, JSON.stringify(after));
    }
  }
  check('landed a fish', landed);

  await key('b'); await sleep(250);
  check('shop opens', (await ev('window.__game.G.overlay')) === 'shop');
  await key('Escape'); await sleep(150);
  await key('j'); await sleep(250);
  check('journal opens', (await ev('window.__game.G.overlay')) === 'journal');
  await key('Escape'); await sleep(150);
  await key('2'); await sleep(200);
  check('spot switch', (await ev('window.__game.G.spot')) === 1);
  await key('q'); await sleep(200);
  check('bait cycle (worm only owned)', (await ev('window.__game.G.bait')) === 'worm');
  await ev('window.__game.G.dayT = 0.9995');
  await sleep(700);
  check('day ends with summary', (await ev('window.__game.G.screen')) === 'end');
  await key('Enter'); await sleep(400);
  check('restart new day', (await ev('window.__game.G.screen')) === 'play');
  check('no page errors', pageErrors.length === 0, pageErrors.join(' | '));
} finally {
  try { ws?.close(); } catch { /* ignore */ }
  chrome.kill(); server.close();
}
const failed = results.filter(([, ok]) => !ok);
console.log(failed.length ? `PLAY-TEST: ${failed.length} FAILURES` : 'PLAY-TEST: ALL PASS');
process.exit(failed.length ? 1 : 0);
