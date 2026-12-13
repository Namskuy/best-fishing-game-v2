// Take the four hand-in screenshots: serve game/ locally, render each
// ?shot= scene in headless Chrome over CDP at a true 1280x800 viewport,
// wait for window.__shotReady, save under screenshots/. PNGs over the
// 256 KiB gate cap are re-saved as quality-84 JPEGs. Node 22 stdlib only
// (plus python3 + PIL for the JPEG fallback).
import { execFile, spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('.', import.meta.url));
const GAME = join(REPO, 'game');
const SHOTS = join(REPO, 'screenshots');
const CHROME = `${process.env.HOME}/.cache/puppeteer/chrome/linux-158.0.8127.88/chrome-linux64/chrome`;
const PORT = 8151, DEBUG_PORT = 9231, WIDTH = 1280, HEIGHT = 800, MAX_BYTES = 262144;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await mkdir(SHOTS, { recursive: true });
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = join(GAME, path === '/' ? 'index.html' : path);
  if (!file.startsWith(GAME)) { res.writeHead(403); res.end(); return; }
  try { await stat(file); } catch { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${DEBUG_PORT}`, `--window-size=${WIDTH},${HEIGHT}`, 'about:blank'],
  { stdio: 'ignore' });

let ws;
try {
  let targets;
  for (let i = 0; i < 40; i++) {
    await sleep(400);
    try { targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json`)).json(); if (targets?.length) break; } catch { /* retry */ }
  }
  const page = targets.find((t) => t.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(); const pageErrors = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') pageErrors.push(JSON.stringify(msg.params).slice(0, 400));
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') pageErrors.push(msg.params.entry.text);
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const mid = ++id; pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    if (r.result?.exceptionDetails) pageErrors.push(JSON.stringify(r.result.exceptionDetails).slice(0, 400));
    return r.result?.result?.value;
  };
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
  const spec = JSON.parse(await readFile(join(REPO, 'shots.json'), 'utf8'));
  for (const entry of spec) {
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html${entry.query}` });
    let ready = false;
    for (let i = 0; i < 60; i++) { await sleep(250); if (await evalJs('window.__shotReady === true')) { ready = true; break; } }
    console.log(`${entry.name}: ready=${ready} state=${JSON.stringify(await evalJs('window.__shotState'))}`);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const bytes = Buffer.from(shot.result.data, 'base64');
    console.log(`${entry.name}: raw PNG ${bytes.length} bytes`);
    if (bytes.length <= MAX_BYTES && entry.name.endsWith('.png')) {
      await writeFile(join(SHOTS, entry.name), bytes);
    } else {
      await writeFile('/tmp/reedlight2-shot.png', bytes);
      await new Promise((resolve, reject) => {
        execFile('python3', ['-c',
          `from PIL import Image; Image.open('/tmp/reedlight2-shot.png').convert('RGB').save(${JSON.stringify(join(SHOTS, entry.name))}, 'JPEG', quality=84)`],
          (err) => (err ? reject(err) : resolve()));
      });
    }
    const finalSize = (await stat(join(SHOTS, entry.name))).size;
    console.log(`${entry.name}: saved ${finalSize} bytes (cap ${MAX_BYTES})`);
    if (finalSize > MAX_BYTES) throw new Error(`${entry.name} over cap`);
  }
  console.log('page errors:', pageErrors.length ? pageErrors : 'none');
} finally {
  try { ws?.close(); } catch { /* ignore */ }
  chrome.kill(); server.close();
}
