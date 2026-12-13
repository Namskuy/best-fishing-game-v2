// Boot, loop and input. Mouse: hold to charge, release to cast, click to
// hook, hold to reel. Keys: 1/2/3 spots, Q bait, W/S depth, B shop, J
// journal, K keep, X release, P pause, M mute, R restart, Enter start.
// Screenshot scenes (?shot=cover|fight|shop|end) stage real game states so
// the four hand-in renders show the game at its best, honestly.

import { G, resetDay, setSeed, spawnAmbientFish, updateWeather, showToast, showBanner, DAY_SECONDS } from './world.js';
import { BAITS, SPECIES } from './data.js';
import { startCharge, releaseCast, hookAttempt, resolveCatch, adjustDepth, updateFishing } from './fishing.js';
import { updateParticles, splashBurst, sparkleBurst, floatText } from './particles.js';
import { drawScene, drawHud, drawCaughtCard, drawShop, drawJournal, drawTitle, drawEnd, shopRows } from './render.js';
import { initAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
setSeed(Number(params.get('seed') || 7));
resetDay();
G.prompt = 'Hold the mouse to charge your cast — release in the gold zone!';

let mouseDown = false, lastTs = 0;
const TUTORIAL = [
  'Hold the mouse to charge — release in the GOLD for a perfect cast!',
  'Nibbles are teases… hook only on the BITE, fast = ⚡ perfect!',
  'Hold to reel, keep tension GREEN. Ease off when it runs!',
  'Keep for coins — or release: it returns ×1.45 bigger ↩',
  'Contracts [top-left] + shop [B] + journal [J]. Chase Gold Day!',
];

function startDay() {
  const keepSeed = params.get('seed');
  resetDay();
  G.screen = 'play';
  G.prompt = TUTORIAL[0];
  showBanner('🌅 Dawn on Reedlight Lake', 'Four minutes to dusk. Contracts are on the board — good fishing!', '#ffe9b0');
  initAudio(); sfx.splash(false);
  status.textContent = 'The fishing day has started. Hold the mouse to charge a cast.';
}

function endDay() {
  G.screen = 'end'; G.phase = 'idle'; G.cast = null; G.fight = null;
  sfx.dayEnd();
  status.textContent = `Day over. Day value ${G.dayValue} coins, ${G.caught} fish caught.`;
}

function cycleBait() {
  const owned = BAITS.filter((b) => G.ownedBaits[b.id]);
  const i = owned.findIndex((b) => b.id === G.bait);
  G.bait = owned[(i + 1) % owned.length].id;
  const bait = BAITS.find((b) => b.id === G.bait);
  showToast(`${bait.icon} Bait: ${bait.name} — ${bait.blurb}`, '#ffe9b0');
  sfx.uiClick();
}

function buyRow(row) {
  const it = row.item;
  if (row.kind === 'bait' && row.owned) { G.bait = it.id; sfx.uiClick(); return; }
  if (row.owned || row.locked) return;
  if (G.coins < it.price) { showToast(`Need ${it.price}c — catch and keep more fish!`, '#ff9d9d'); return; }
  G.coins -= it.price;
  if (row.kind === 'bait') { G.ownedBaits[it.id] = true; G.bait = it.id; }
  else G.gear[it.track] = it.tier;
  sfx.buy();
  showToast(`Bought ${it.name}!`, '#7fe0a8');
}

function pressAction() {
  initAudio();
  if (G.screen === 'title') { startDay(); return; }
  if (G.screen === 'end') { startDay(); return; }
  if (G.overlay) return;
  if (G.phase === 'idle') startCharge();
  else if (G.phase === 'bite' || G.phase === 'nibble') hookAttempt();
}
function releaseAction() {
  if (G.screen !== 'play' || G.overlay) return;
  if (G.phase === 'charging') {
    releaseCast();
    if (G.tutorialStep === 0) { G.tutorialStep = 1; }
  }
}

canvas.addEventListener('mousedown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (1280 / rect.width);
  const y = (e.clientY - rect.top) * (800 / rect.height);
  mouseDown = true;
  if (G.overlay === 'shop') {
    const row = shopRows().find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (row) buyRow(row);
    return;
  }
  if (G.phase === 'caught') {
    if (x >= 430 && x <= 620 && y >= 484 && y <= 540) resolveCatch(true);
    else if (x >= 660 && x <= 850 && y >= 484 && y <= 540) resolveCatch(false);
    return;
  }
  pressAction();
});
window.addEventListener('mouseup', () => { mouseDown = false; releaseAction(); });
canvas.addEventListener('wheel', (e) => { adjustDepth(e.deltaY > 0 ? 0.12 : -0.12); }, { passive: true });

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') {
    e.preventDefault();
    if (!e.repeat) { mouseDown = true; pressAction(); }
    return;
  }
  if (G.screen === 'title' || G.screen === 'end') return;
  if (k === '1' || k === '2' || k === '3') {
    if (G.phase === 'idle') {
      G.spot = Number(k) - 1; sfx.uiClick();
      showToast(['🌾 Reed Shallows — warm and busy', '🌊 Deep Channel — cold, dark, big fish', '🏮 Old Pier — lantern light, koi at dusk'][G.spot], '#bfe9ff');
    }
  } else if (k === 'q') cycleBait();
  else if (k === 'w') adjustDepth(-0.12);
  else if (k === 's') adjustDepth(0.12);
  else if (k === 'b') { G.overlay = G.overlay === 'shop' ? null : 'shop'; sfx.uiClick(); }
  else if (k === 'j') { G.overlay = G.overlay === 'journal' ? null : 'journal'; sfx.uiClick(); }
  else if (k === 'p') { G.overlay = G.overlay === 'pause' ? null : 'pause'; }
  else if (k === 'm') showToast(toggleMute() ? '🔇 Sound off' : '🔊 Sound on', '#bfe9ff');
  else if (k === 'r') startDay();
  else if (k === 'k') resolveCatch(true);
  else if (k === 'x') resolveCatch(false);
  else if (k === 'escape') G.overlay = null;
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') { mouseDown = false; releaseAction(); }
});

function updateAmbient(dt) {
  for (const f of G.ambientFish) {
    if (f.jumpT >= 0) {
      f.jumpT += dt * 1.15;
      if (f.jumpT >= 1) { f.jumpT = -1; f.x += f.dir * 130; splashBurst(f.x, 360, 1.1); f.jumpAt = G.time + 9 + Math.random() * 24; }
    } else {
      f.x += f.dir * f.speed * dt;
      if (f.x > 1320) f.dir = -1;
      if (f.x < 330) f.dir = 1;
      if (G.time > f.jumpAt && f.x > 460 && f.x < 1180) { f.jumpT = 0; splashBurst(f.x, 360, 1.2); }
    }
  }
  for (const c of G.clouds) { c.x += c.v * dt * (G.weather === 'breeze' ? 3.2 : 1); if (c.x > 1420) c.x = -160; }
  if (Math.random() < dt * 0.5) {
    const x = 460 + Math.random() * 740;
    splashBurst(x, 360 + Math.random() * 30, 0.45);
  }
}

function update(dt) {
  G.time += dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 26);
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 1.6);
  if (G.toast) { G.toast.life += dt; if (G.toast.life >= G.toast.ttl) G.toast = null; }
  if (G.banner) { G.banner.life += dt; if (G.banner.life >= G.banner.ttl) G.banner = null; }
  updateAmbient(dt);
  updateParticles(dt);
  if (G.screen !== 'play' || G.overlay === 'pause') return;
  if (!G.overlay) {
    G.dayT += dt / DAY_SECONDS;
    if (G.dayT >= 1) { G.dayT = 1; endDay(); return; }
    updateWeather(dt);
    const before = G.phase;
    updateFishing(dt, mouseDown);
    if (before !== 'caught' && G.phase === 'caught' && G.tutorialStep < 3) G.tutorialStep = 3;
    if (before === 'caught' && G.phase === 'idle' && G.tutorialStep === 3) {
      G.tutorialStep = 4; showToast(TUTORIAL[4], '#ffe9b0');
    }
  }
}

function draw() {
  drawScene(ctx);
  if (G.screen === 'title') { drawTitle(ctx); return; }
  drawHud(ctx);
  if (G.phase === 'caught') drawCaughtCard(ctx);
  if (G.overlay === 'shop') drawShop(ctx);
  if (G.overlay === 'journal') drawJournal(ctx);
  if (G.overlay === 'pause') {
    ctx.fillStyle = 'rgba(4,16,26,0.55)'; ctx.fillRect(0, 0, 1280, 800);
    ctx.font = '900 54px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9b0';
    ctx.fillText('⏸ Paused — P to resume', 640, 410);
  }
  if (G.screen === 'end') drawEnd(ctx);
}

function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  if (!G.frozen) update(dt);
  draw();
  requestAnimationFrame(frame);
}

// ---- Screenshot staging: real states, frozen at their best frame ----
function stageRichHud() {
  G.screen = 'play'; G.coins = 342; G.dayValue = 486; G.caught = 9; G.kept = 7; G.released = 2;
  G.combo = 5; G.bestCombo = 5; G.perfectHooks = 4; G.perfectCasts = 3;
  G.gear = { rod: 2, line: 2, reel: 2, hat: 1, lantern: 1, cooler: 1 };
  G.ownedBaits = { worm: true, corn: true, lure: true };
  G.journal = { minnow: 0.32, perch: 0.74, bluegill: 0.9, trout: 1.6, bass: 2.62, pike: 3.9, koi: 4.82 };
  G.best = { name: 'Golden Koi', kg: 4.82 };
  G.log = [
    { name: 'Golden Koi', kg: 4.82, coins: 214, kept: true, rarity: 'epic', returned: true },
    { name: 'Northern Pike', kg: 3.90, coins: 118, kept: true, rarity: 'rare', returned: false },
    { name: 'Largemouth Bass', kg: 2.62, coins: 64, kept: true, rarity: 'uncommon', returned: false },
    { name: 'Moon Carp', kg: 3.15, coins: 0, kept: false, rarity: 'rare', returned: false },
    { name: 'Rainbow Trout', kg: 1.60, coins: 41, kept: true, rarity: 'uncommon', returned: false },
    { name: 'Sunny Perch', kg: 0.74, coins: 18, kept: true, rarity: 'common', returned: false },
  ];
  G.contracts = [
    { text: 'Catch 3 Sunny Perch', need: 3, progress: 3, reward: 60, done: true },
    { text: 'Catch any Rare-or-better', need: 1, progress: 1, reward: 120, done: true },
    { text: 'Reach a ×4 combo', need: 4, progress: 3, reward: 100, done: false },
  ];
}

function stageShot(name) {
  stageRichHud();
  G.frozen = true;
  if (name === 'cover') {
    // Golden hour, a Golden Koi leaping on the line — the cover frame.
    G.dayT = 0.86; G.weather = 'golden'; G.spot = 2; G.bait = 'corn'; G.time = 42;
    const koi = SPECIES.find((s) => s.id === 'koi');
    G.phase = 'fight';
    G.fight = { fish: { species: koi, kg: 4.82, returned: true, returnName: 'Moonpie' }, perfect: true,
      x: 706, y: 430, stamina: 38, maxStamina: 96, distance: 388, tension: 58,
      strain: 0, slack: 0, runT: 9, running: 0, jumpT: 0.46, t: 3.2 };
    G.banner = { title: '↩ Moonpie returned!', sub: 'Golden Koi came back at 4.82 kg — the lake remembered.', color: '#ffd94d', life: 0.5, ttl: 99 }; G.bannerY = 128;
    G.prompt = 'Hold to reel — keep tension in the GREEN. Ease off when it runs!';
    splashBurst(706, 364, 2.4); splashBurst(648, 368, 1.2);
    sparkleBurst(706, 240, '#ffd94d', 46);
    floatText(706, 300, '⚡ PERFECT HOOK!', '#ffd94d', 32);
  } else if (name === 'fight') {
    G.dayT = 0.44; G.weather = 'rain'; G.spot = 1; G.bait = 'lure'; G.time = 88;
    const pike = SPECIES.find((s) => s.id === 'pike');
    G.phase = 'fight';
    G.fight = { fish: { species: pike, kg: 5.4, returned: false }, perfect: false,
      x: 876, y: 520, stamina: 61, maxStamina: 118, distance: 612, tension: 71,
      strain: 0, slack: 0, runT: 9, running: 1, jumpT: -1, t: 5.1 };
    G.prompt = 'Hold to reel — keep tension in the GREEN. Ease off when it runs!';
    splashBurst(876, 392, 1.5);
  } else if (name === 'shop') {
    G.dayT = 0.68; G.weather = 'breeze'; G.spot = 2; G.bait = 'corn'; G.time = 130;
    G.phase = 'idle'; G.overlay = 'shop';
    G.prompt = '';
  } else if (name === 'end') {
    G.dayT = 0.99; G.weather = 'golden'; G.time = 210;
    G.screen = 'end'; G.dayValue = 864; G.coins = 512;
    G.returns = [{ speciesId: 'carp', kg: 4.57, name: 'Granny', readyAt: 1 }];
    G.stats = { casts: 21, bites: 14, snapped: 1, escaped: 2, contractCoins: 180 };
    G.prompt = '';
  }
  // Settle particles into the frame, then freeze.
  for (let i = 0; i < 14; i++) updateParticles(0.033);
  draw();
  window.__shotState = { shot: name, phase: G.phase, screen: G.screen, dayValue: G.dayValue, caught: G.caught };
  window.__shotReady = true;
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else requestAnimationFrame(frame);

// Test hook: the play-test drives real input events and reads this.
window.__game = { G, startDay, pressAction, releaseAction };
