// All drawing: a living lake from dawn to dusk — layered sky, sun path on
// the water, pine ridges, reeds and lily pads, a lantern dock, an angler
// whose rod bends with the fight, twelve hand-drawn species, and a HUD that
// always shows the goal: coins, day value, medal progress, combo, contracts,
// catch log and journal. Canvas 2D, every pixel drawn in code.

import { G, phaseName, clockText, journalCount } from './world.js';
import { SPECIES, SPOTS, BAITS, SHOP, MEDALS, RARITY, WEATHERS } from './data.js';
import { ROD_TIP, WATER_Y, chargeLevel } from './fishing.js';
import { drawParticles } from './particles.js';

const W = 1280, H = 800;
const SKY_KEYS = [
  { t: 0,    top: '#3a4a7a', mid: '#e8845f', low: '#ffd9a0', water1: '#2e5f74', water2: '#122e42', sun: '#ffe9b0' },
  { t: 0.3,  top: '#4a90c4', mid: '#a8d4ec', low: '#eaf6ff', water1: '#2f7d9b', water2: '#17465e', sun: '#fff6d8' },
  { t: 0.55, top: '#3d8fd1', mid: '#9fd8f2', low: '#e8fbff', water1: '#2b8aa8', water2: '#155066', sun: '#ffffff' },
  { t: 0.8,  top: '#5a6bb0', mid: '#f2a65e', low: '#ffd9a0', water1: '#2e6b7d', water2: '#16324a', sun: '#ffd98a' },
  { t: 1,    top: '#2c2a55', mid: '#c65d7b', low: '#ff9e6b', water1: '#274b63', water2: '#0e2438', sun: '#ffb37a' },
];
function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}
export function palette(dayT) {
  let i = 0;
  while (i < SKY_KEYS.length - 2 && dayT > SKY_KEYS[i + 1].t) i++;
  const a = SKY_KEYS[i], b = SKY_KEYS[i + 1];
  const t = Math.max(0, Math.min(1, (dayT - a.t) / (b.t - a.t)));
  const out = {};
  for (const k of ['top', 'mid', 'low', 'water1', 'water2', 'sun']) out[k] = mix(a[k], b[k], t);
  return out;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(9,26,38,${alpha})`; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,255,0.35)'; ctx.lineWidth = 1.4; rr(ctx, x, y, w, h, 12); ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#fff', align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`; ctx.textAlign = align;
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

export function drawScene(ctx) {
  const pal = palette(G.dayT), t = G.time;
  ctx.save();
  if (G.shake > 0.2) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  drawSky(ctx, pal, t);
  drawRidges(ctx, pal, t);
  drawWater(ctx, pal, t);
  drawAmbientFish(ctx, t);
  drawShoreAndDock(ctx, pal, t);
  drawLineAndBobber(ctx, t);
  drawFightFish(ctx, t);
  drawParticles(ctx);
  if (G.weather === 'rain') drawRain(ctx, t);
  if (G.dayT > 0.78) drawFireflies(ctx, t);
  ctx.restore();
  if (G.flash > 0) { ctx.fillStyle = `rgba(255,230,160,${(G.flash * 0.5).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  const vig = ctx.createRadialGradient(640, 400, 420, 640, 400, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(4,14,24,0.42)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
}

function drawSky(ctx, pal, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.top); g.addColorStop(0.62, pal.mid); g.addColorStop(1, pal.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y + 2);
  const sunX = 180 + G.dayT * 920, sunY = 300 - Math.sin(G.dayT * Math.PI) * 215;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,240,190,0.95)'); glow.addColorStop(0.25, 'rgba(255,214,140,0.45)');
  glow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sunX, sunY, 190, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  G.sunX = sunX;
  for (const c of G.clouds) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      ctx.beginPath(); ctx.ellipse(c.x + dx * c.s, c.y + dy * c.s, r * c.s * 1.7, r * c.s * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(30,44,60,0.8)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((t * 26 + i * 270) % 1500) - 110, by = 84 + i * 26 + Math.sin(t * 1.4 + i) * 7;
    const flap = Math.sin(t * 9 + i * 2) * 6;
    ctx.beginPath(); ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap); ctx.stroke();
  }
}

function drawRidges(ctx, pal, t) {
  const ridge = (base, amp, color, seedOff) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= W; x += 32) {
      const y = base - Math.abs(Math.sin(x * 0.004 + seedOff)) * amp - Math.sin(x * 0.011 + seedOff * 2) * amp * 0.3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  };
  ridge(330, 120, 'rgba(70,100,130,0.55)', 1.7);
  ridge(344, 78, 'rgba(44,84,74,0.8)', 4.2);
  // Pine forest silhouette
  ctx.fillStyle = '#1d4636';
  for (let x = 6; x < W; x += 26) {
    const hgt = 34 + ((x * 37) % 41);
    const sway = Math.sin(t * 0.9 + x * 0.05) * 1.6;
    ctx.beginPath();
    ctx.moveTo(x + sway, WATER_Y - hgt); ctx.lineTo(x - 11, WATER_Y - 4); ctx.lineTo(x + 11, WATER_Y - 4);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 2, WATER_Y - 8, 4, 8);
  }
}

function drawWater(ctx, pal, t) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, pal.water1); g.addColorStop(1, pal.water2);
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Sun path shimmer
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 12 + i * 9.4;
    const spread = 26 + i * 3.4;
    const x = G.sunX + Math.sin(t * 2.1 + i * 1.7) * spread * 0.55;
    const len = 14 + ((i * 53) % 38);
    ctx.strokeStyle = `rgba(255,226,160,${(0.5 - i * 0.009).toFixed(3)})`; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
  }
  // Wave lines + caustic sparkles
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 9; row++) {
    const y = WATER_Y + 34 + row * 48;
    ctx.strokeStyle = `rgba(200,238,255,${0.16 - row * 0.012})`;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) ctx.lineTo(x, y + Math.sin(x * 0.014 + t * 1.6 + row * 1.3) * 3.4);
    ctx.stroke();
  }
  for (let i = 0; i < 60; i++) {
    const x = (i * 211 + Math.sin(t * 0.7 + i) * 22) % W, y = WATER_Y + 20 + ((i * 97) % 410);
    ctx.fillStyle = `rgba(255,255,255,${0.1 + 0.14 * Math.abs(Math.sin(t * 2.4 + i * 2.1))})`;
    ctx.beginPath(); ctx.ellipse(x, y, 5 + (i % 4) * 2, 1.6, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Lily pads with flowers (shallows dressing)
  const pads = [[470, 560], [540, 610], [1120, 590], [1180, 660], [980, 700], [430, 700]];
  for (const [x, y] of pads) {
    ctx.fillStyle = '#2f7d4f'; ctx.beginPath(); ctx.ellipse(x, y, 34, 11, 0, 0.4, Math.PI * 2 - 0.4); ctx.fill();
    ctx.fillStyle = '#3f9d63'; ctx.beginPath(); ctx.ellipse(x - 4, y - 2, 26, 8, 0, 0.4, Math.PI * 2 - 0.4); ctx.fill();
  }
  for (const [x, y] of [[540, 604], [1180, 654]]) {
    ctx.fillStyle = '#ffb7d5';
    for (let p = 0; p < 5; p++) {
      const a = p / 5 * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 7, y + Math.sin(a) * 3.4, 7, 4, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill();
  }
}

// One detailed fish: gradient body, tail wag, fins, scales/bars/spots/glow
// patterns per species, eye and gill. dir = facing (+1 right, -1 left).
export function drawFish(ctx, x, y, len, sp, dir = 1, wag = 0, alpha = 1, tilt = 0) {
  const hgt = len * (sp.id === 'eel' ? 0.2 : 0.34);
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(dir, 1); ctx.globalAlpha = alpha;
  const tailSwing = Math.sin(wag) * len * 0.1;
  // Tail fin
  ctx.fillStyle = sp.fin;
  ctx.beginPath(); ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.72, -hgt * 0.95 + tailSwing, -len * 0.78, -hgt * 0.75 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.62, tailSwing * 0.6, -len * 0.78, hgt * 0.75 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.72, hgt * 0.95 + tailSwing, -len * 0.42, 0); ctx.fill();
  // Dorsal fin
  ctx.beginPath(); ctx.moveTo(-len * 0.18, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 1.05, len * 0.2, -hgt * 0.4);
  ctx.quadraticCurveTo(0, -hgt * 0.3, -len * 0.18, -hgt * 0.42); ctx.fill();
  // Body
  const g = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  g.addColorStop(0, sp.body); g.addColorStop(0.55, sp.body); g.addColorStop(1, sp.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.bezierCurveTo(-len * 0.3, -hgt * 0.62, len * 0.16, -hgt * 0.6, len * 0.42, -hgt * 0.12);
  ctx.quadraticCurveTo(len * 0.52, 0, len * 0.42, hgt * 0.14);
  ctx.bezierCurveTo(len * 0.16, hgt * 0.62, -len * 0.3, hgt * 0.6, -len * 0.46, 0);
  ctx.fill();
  ctx.save(); ctx.clip();
  // Patterns
  if (sp.pattern === 'bars') {
    ctx.fillStyle = 'rgba(60,40,20,0.4)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-len * 0.32 + i * len * 0.15, -hgt / 2, len * 0.055, hgt);
  } else if (sp.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(20,40,26,0.45)';
    ctx.beginPath(); ctx.ellipse(0, 0, len * 0.46, hgt * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = 'rgba(255,244,200,0.75)';
    for (let i = 0; i < 14; i++) {
      const sx = -len * 0.38 + ((i * 67) % 80) / 100 * len, sy = -hgt * 0.34 + ((i * 41) % 60) / 100 * hgt;
      ctx.beginPath(); ctx.arc(sx, sy, len * 0.028, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sp.pattern === 'rainbow') {
    const bands = ['rgba(255,90,90,0.55)', 'rgba(255,180,80,0.55)', 'rgba(255,240,140,0.5)', 'rgba(120,220,160,0.5)'];
    bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-len / 2, -hgt * 0.3 + i * hgt * 0.17, len, hgt * 0.15); });
  } else if (sp.pattern === 'scales' || sp.pattern === 'plates') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.6;
    for (let rI = 0; rI < 3; rI++) for (let cI = 0; cI < 7; cI++) {
      ctx.beginPath(); ctx.arc(-len * 0.36 + cI * len * 0.12 + (rI % 2) * 8, -hgt * 0.26 + rI * hgt * 0.27, len * 0.062, 0.15, Math.PI - 0.15); ctx.stroke();
    }
  } else if (sp.pattern === 'glow') {
    ctx.fillStyle = 'rgba(255,150,60,0.9)';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-len * 0.4 + i * len * 0.13, Math.sin(i * 1.4) * hgt * 0.16, len * 0.03, 0, Math.PI * 2); ctx.fill(); }
  } else if (sp.pattern === 'crown') {
    ctx.fillStyle = 'rgba(201,162,39,0.85)';
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-len * 0.38 + i * len * 0.1, -hgt * 0.3, len * 0.032, 0, Math.PI * 2); ctx.fill(); }
  }
  // Sheen
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath(); ctx.ellipse(len * 0.05, -hgt * 0.28, len * 0.3, hgt * 0.14, -0.12, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Pectoral fin, gill, eye, mouth
  ctx.fillStyle = sp.fin;
  ctx.beginPath(); ctx.moveTo(len * 0.14, hgt * 0.12);
  ctx.quadraticCurveTo(len * 0.02, hgt * 0.62 + Math.sin(wag * 1.4) * 4, len * 0.24, hgt * 0.34); ctx.fill();
  ctx.strokeStyle = 'rgba(10,26,36,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.24, 0, hgt * 0.34, -1.1, 1.1); ctx.stroke();
  if (sp.pattern === 'whiskers') {
    ctx.strokeStyle = 'rgba(240,248,255,0.9)'; ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.44, s * hgt * 0.08);
      ctx.quadraticCurveTo(len * 0.62, s * hgt * 0.3, len * 0.7, s * hgt * 0.16); ctx.stroke();
    }
  }
  if (sp.pattern === 'crown') {
    ctx.fillStyle = '#ffd94d';
    const cx = len * 0.3, cy = -hgt * 0.52;
    ctx.beginPath(); ctx.moveTo(cx - 16, cy); ctx.lineTo(cx - 16, cy - 15); ctx.lineTo(cx - 6, cy - 6);
    ctx.lineTo(cx, cy - 19); ctx.lineTo(cx + 6, cy - 6); ctx.lineTo(cx + 16, cy - 15); ctx.lineTo(cx + 16, cy);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(len * 0.34, -hgt * 0.12, len * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10222e'; ctx.beginPath(); ctx.arc(len * 0.355, -hgt * 0.12, len * 0.026, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(10,26,36,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.47, hgt * 0.08, len * 0.05, 2.6, 4.2); ctx.stroke();
  ctx.restore();
}

function drawAmbientFish(ctx, t) {
  for (const f of G.ambientFish) {
    if (f.jumpT >= 0) {
      const p = f.jumpT, x = f.x + f.dir * p * 130;
      const y = WATER_Y + 8 - Math.sin(p * Math.PI) * 118;
      drawFish(ctx, x, y, f.species.len * f.scale * 1.15, f.species, f.dir, t * 16 + f.phase, 1, f.dir * (p - 0.5) * 1.5);
    } else {
      const y = f.y + Math.sin(t * 1.3 + f.phase) * 9;
      drawFish(ctx, f.x, y, f.species.len * f.scale, f.species, f.dir, t * 7 + f.phase, 0.34);
    }
  }
}

function drawShoreAndDock(ctx, pal, t) {
  // Reeds right shore + left
  const reedBank = (x0, n) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + i * 17 + ((i * 29) % 9);
      const hgt = 92 + ((i * 47) % 74);
      const sway = Math.sin(t * 1.5 + i * 0.8) * 5;
      ctx.strokeStyle = i % 3 ? '#3d7a44' : '#2f6337'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, WATER_Y + 26);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - hgt * 0.6, x + sway, WATER_Y - hgt + 16); ctx.stroke();
      if (i % 4 === 1) {
        ctx.fillStyle = '#7a4a26';
        ctx.beginPath(); ctx.ellipse(x + sway, WATER_Y - hgt + 6, 5.4, 17, sway * 0.02, 0, Math.PI * 2); ctx.fill();
      }
    }
  };
  reedBank(1108, 10); reedBank(8, 4);
  // Dock planks + posts
  const dockY = 330;
  ctx.fillStyle = '#5d4028';
  for (const px of [86, 196, 306]) ctx.fillRect(px, dockY, 15, 92);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#8a6238' : '#9c7040';
    ctx.fillRect(52 + i * 37, dockY - 14, 35, 15);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(52, dockY + 1, 333, 5);
  // Lantern posts (lit at dusk / with lantern gear)
  for (const lx of [70, 368]) {
    ctx.fillStyle = '#4a3421'; ctx.fillRect(lx, dockY - 92, 7, 80);
    const lit = G.dayT > 0.62 || G.gear.lantern;
    if (lit) {
      const glow = ctx.createRadialGradient(lx + 3, dockY - 100, 4, lx + 3, dockY - 100, 74);
      glow.addColorStop(0, 'rgba(255,196,92,0.75)'); glow.addColorStop(1, 'rgba(255,196,92,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx + 3, dockY - 100, 74, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = lit ? '#ffcf7a' : '#cfd8dc';
    rr(ctx, lx - 7, dockY - 114, 21, 27, 5); ctx.fill();
    ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 2.4; rr(ctx, lx - 7, dockY - 114, 21, 27, 5); ctx.stroke();
    ctx.fillStyle = '#3a2a18'; ctx.beginPath();
    ctx.moveTo(lx - 11, dockY - 114); ctx.lineTo(lx + 3, dockY - 126); ctx.lineTo(lx + 17, dockY - 114); ctx.fill();
  }
  drawAngler(ctx, t, dockY);
  // Bucket + tackle box on the dock
  ctx.fillStyle = '#c9553e'; ctx.beginPath();
  ctx.moveTo(118, dockY - 14); ctx.lineTo(124, dockY - 46); ctx.lineTo(158, dockY - 46); ctx.lineTo(164, dockY - 14); ctx.fill();
  ctx.fillStyle = '#e8eef2'; ctx.fillRect(122, dockY - 50, 38, 7);
  ctx.fillStyle = '#2e6b7d'; rr(ctx, 322, dockY - 40, 52, 27, 5); ctx.fill();
  ctx.fillStyle = '#ffd94d'; ctx.fillRect(342, dockY - 40, 12, 9);
}

function drawAngler(ctx, t, dockY) {
  const x = 238, feetY = dockY - 14;
  const bend = G.phase === 'fight' && G.fight ? G.fight.tension / 100 : G.phase === 'charging' ? 0.35 : 0.12;
  const lean = bend * 0.16;
  ctx.save(); ctx.translate(x, feetY); ctx.rotate(-lean * 0.4);
  // Legs + boots
  ctx.fillStyle = '#33506b'; ctx.fillRect(-13, -58, 11, 52); ctx.fillRect(4, -58, 11, 52);
  ctx.fillStyle = '#3a2a18'; ctx.fillRect(-16, -9, 17, 9); ctx.fillRect(2, -9, 17, 9);
  // Vest body
  const g = ctx.createLinearGradient(0, -118, 0, -54);
  g.addColorStop(0, '#3f7d4e'); g.addColorStop(1, '#2c5c39');
  ctx.fillStyle = g; rr(ctx, -19, -118, 40, 64, 11); ctx.fill();
  ctx.fillStyle = '#e8b04e'; ctx.fillRect(-19, -84, 40, 6);
  ctx.fillStyle = '#2c5c39'; rr(ctx, -14, -76, 13, 15, 3); ctx.fill(); rr(ctx, 4, -76, 13, 15, 3); ctx.fill();
  // Head + hat (lucky hat glows gold)
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(1, -132, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10222e'; ctx.beginPath(); ctx.arc(9, -134, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b5774d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(8, -126, 5, 0.3, 2.4); ctx.stroke();
  ctx.fillStyle = G.gear.hat ? '#e8b04e' : '#6b4a2a';
  ctx.beginPath(); ctx.ellipse(1, -144, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  rr(ctx, -15, -163, 32, 21, 7); ctx.fill();
  ctx.fillStyle = '#c9553e'; ctx.fillRect(-15, -148, 32, 6);
  // Arms to the rod grip
  ctx.strokeStyle = '#f2c49b'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(12, -106); ctx.lineTo(44, -84); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -96); ctx.lineTo(38, -70); ctx.stroke();
  ctx.restore();
  // Rod: quadratic bend grows with tension
  const gripX = x + 40, gripY = feetY - 76;
  const tipX = ROD_TIP.x + bend * 26, tipY = ROD_TIP.y + bend * 44;
  ctx.strokeStyle = G.gear.rod >= 3 ? '#263238' : '#7a4a26'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gripX - 14, gripY + 12);
  ctx.quadraticCurveTo(gripX + 46, gripY - 66 + bend * 30, tipX, tipY); ctx.stroke();
  ctx.fillStyle = '#cfd8dc'; ctx.beginPath(); ctx.arc(gripX + 4, gripY + 8, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#78909c'; ctx.beginPath(); ctx.arc(gripX + 4, gripY + 8, 4, 0, Math.PI * 2); ctx.fill();
  G.rodTipDraw = { x: tipX, y: tipY };
}

function lineTo(ctx, x, y, sag) {
  const tip = G.rodTipDraw || ROD_TIP;
  ctx.strokeStyle = 'rgba(240,250,255,0.92)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + x) / 2, Math.max(tip.y, y) + sag, x, y); ctx.stroke();
}

function drawLineAndBobber(ctx, t) {
  if (G.phase === 'casting' && G.cast) {
    const p = G.cast.flyT;
    const x = G.cast.fromX + (G.cast.x - G.cast.fromX) * p;
    const y = G.cast.fromY + (WATER_Y + 12 - G.cast.fromY) * p - Math.sin(p * Math.PI) * 150;
    lineTo(ctx, x, y, 26);
    drawBobber(ctx, x, y, 0);
    return;
  }
  if (!G.cast || !['waiting', 'nibble', 'bite'].includes(G.phase)) return;
  const bobY = WATER_Y + 12 + Math.sin(t * 2.6 + G.cast.bobT) * 3 + (G.cast.dip || 0) * 13;
  lineTo(ctx, G.cast.x, bobY, 44);
  // Depth line down to the bait + fish shadow circling
  ctx.strokeStyle = 'rgba(220,244,255,0.4)'; ctx.setLineDash([4, 6]); ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(G.cast.x, bobY); ctx.lineTo(G.cast.x, G.cast.y); ctx.stroke();
  ctx.setLineDash([]);
  const circ = t * 1.7;
  const fx = G.cast.x + Math.cos(circ) * 62, fy = G.cast.y + Math.sin(circ) * 15;
  const sp = G.cast.fish ? G.cast.fish.species : SPECIES[1];
  drawFish(ctx, fx, fy, sp.len * 0.8, sp, Math.cos(circ + 0.4) > Math.cos(circ) ? 1 : -1, t * 9, 0.55);
  ctx.fillStyle = '#ffb37a'; ctx.beginPath(); ctx.arc(G.cast.x, G.cast.y, 5, 0, Math.PI * 2); ctx.fill();
  drawBobber(ctx, G.cast.x, bobY, G.cast.dip || 0);
  if (G.phase === 'bite') {
    const pulse = 1 + Math.sin(t * 22) * 0.14;
    ctx.save(); ctx.translate(G.cast.x, bobY - 74); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#e63946'; rr(ctx, -58, -30, 116, 46, 12); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; rr(ctx, -58, -30, 116, 46, 12); ctx.stroke();
    text(ctx, 'BITE!', 0, 4, 32, '#fff', 'center', 900);
    ctx.restore();
  }
}
function drawBobber(ctx, x, y, dip) {
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(x, y, 10, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(10,26,36,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(220,244,255,0.6)';
  ctx.beginPath(); ctx.ellipse(x, y + 8, 20 + dip * 12, 5 + dip * 3, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawFightFish(ctx, t) {
  if (G.phase !== 'fight' || !G.fight) return;
  const f = G.fight, sp = f.fish.species;
  const len = sp.len * (0.75 + Math.min(0.85, f.fish.kg * 0.09));
  if (f.jumpT >= 0) {
    const p = f.jumpT;
    const y = WATER_Y + 6 - Math.sin(p * Math.PI) * 165;
    lineTo(ctx, f.x - len * 0.42, y, 6);
    drawFish(ctx, f.x, y, len, sp, -1, t * 20, 1, (p - 0.5) * 1.7);
    text(ctx, 'IT LEAPS! Ease off!', f.x, WATER_Y - 18, 25, '#ffd94d', 'center', 900);
  } else {
    const y = f.y + Math.sin(t * 5.2) * 7;
    lineTo(ctx, f.x - len * 0.44, y - 4, 10);
    drawFish(ctx, f.x, y, len, sp, -1, t * (f.running > 0 ? 18 : 11), 0.96, Math.sin(t * 3.1) * 0.09);
    if (f.running > 0) text(ctx, 'IT RUNS! 💨', f.x, WATER_Y - 34, 25, '#ff9d9d', 'center', 900);
  }
}

function drawRain(ctx, t) {
  ctx.strokeStyle = 'rgba(190,225,255,0.5)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = ((i * 173 + t * 260) % 1340) - 30, y = ((i * 211 + t * 760) % 830) - 15;
    ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 24);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(30,50,80,0.16)'; ctx.fillRect(0, 0, W, H);
}
function drawFireflies(ctx, t) {
  for (const f of G.fireflies) {
    const x = f.x + Math.sin(t * 0.7 + f.p) * 26, y = f.y + Math.cos(t * 0.9 + f.p * 2) * 16;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.8 + f.p));
    ctx.fillStyle = `rgba(255,240,160,${a.toFixed(2)})`;
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,240,160,${(a * 0.22).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
  }
}

// ---------------- HUD ----------------
export function drawHud(ctx) {
  // Top bar
  panel(ctx, 14, 12, 1252, 58, 0.82);
  text(ctx, '🎣 Reedlight Lake II', 30, 50, 27, '#ffe9b0', 'left', 900);
  const w = WEATHERS[G.weather];
  text(ctx, `${phaseName(G.dayT)} ${clockText(G.dayT)}`, 330, 50, 23, '#fff');
  text(ctx, `${w.icon} ${w.name}`, 472, 50, 20, '#bfe9ff');
  // Day progress sun-track
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, 330, 56, 250, 7, 4); ctx.fill();
  const grad = ctx.createLinearGradient(330, 0, 580, 0);
  grad.addColorStop(0, '#ffb37a'); grad.addColorStop(0.5, '#ffe9b0'); grad.addColorStop(1, '#ff8a6b');
  ctx.fillStyle = grad; rr(ctx, 330, 56, 250 * G.dayT, 7, 4); ctx.fill();
  ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(330 + 250 * G.dayT, 59.5, 7, 0, Math.PI * 2); ctx.fill();
  text(ctx, `🪙 ${G.coins}c`, 636, 50, 24, '#ffd94d');
  text(ctx, `Day value ${G.dayValue}c`, 752, 50, 22, '#fff');
  if (G.combo >= 2) text(ctx, `🔥 ×${G.combo} COMBO`, 958, 50, 22, '#ffb37a');
  text(ctx, `🐟 ${G.caught} caught`, 1118, 50, 21, '#bfe9ff');
  // Medal progress under top bar
  const next = MEDALS.find((m) => G.dayValue < m.at) || MEDALS[MEDALS.length - 1];
  const prevAt = MEDALS[MEDALS.indexOf(next) - 1]?.at || 0;
  panel(ctx, 640, 76, 352, 34, 0.66);
  text(ctx, `🏅 ${next.name} ${next.at}c`, 654, 99, 17, next.color);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, 826, 86, 152, 13, 6); ctx.fill();
  ctx.fillStyle = next.color;
  rr(ctx, 826, 86, 152 * Math.min(1, (G.dayValue - prevAt) / (next.at - prevAt)), 13, 6); ctx.fill();
  drawContractsCard(ctx);
  drawLogCard(ctx);
  drawSpotAndBait(ctx);
  if (G.phase === 'charging') drawChargeBar(ctx);
  if (G.phase === 'fight' && G.fight) drawFightHud(ctx);
  if (G.prompt && G.screen === 'play' && !G.overlay && G.phase !== 'caught') {
    ctx.font = '700 22px system-ui'; const wdt = ctx.measureText(G.prompt).width + 44;
    panel(ctx, 640 - wdt / 2, 688, wdt, 44, 0.85);
    text(ctx, G.prompt, 640, 718, 22, '#fff', 'center');
  }
  if (G.toast) {
    const a = Math.min(1, G.toast.life * 4, (G.toast.ttl - G.toast.life) * 2);
    ctx.globalAlpha = Math.max(0, a);
    ctx.font = '700 21px system-ui'; const wdt = ctx.measureText(G.toast.text).width + 40;
    panel(ctx, 640 - wdt / 2, 118, wdt, 42, 0.9);
    text(ctx, G.toast.text, 640, 147, 21, G.toast.color, 'center');
    ctx.globalAlpha = 1;
  }
  if (G.banner) {
    const p = G.banner.life / G.banner.ttl;
    const scale = p < 0.14 ? 0.7 + (p / 0.14) * 0.36 : 1.06 - Math.min(0.06, (p - 0.14) * 0.1);
    ctx.save(); ctx.translate(428, 150); ctx.scale(scale, scale);
    ctx.globalAlpha = p > 0.82 ? (1 - p) / 0.18 : 1;
    panel(ctx, -282, -50, 564, 100, 0.88);
    text(ctx, G.banner.title, 0, -8, 36, G.banner.color, 'center', 900);
    text(ctx, G.banner.sub, 0, 30, 19, '#eaf6ff', 'center', 600);
    ctx.restore(); ctx.globalAlpha = 1;
  }
}

function drawContractsCard(ctx) {
  panel(ctx, 14, 452, 322, 128, 0.72);
  text(ctx, '📜 Today’s contracts', 28, 478, 19, '#ffe9b0', 'left', 900);
  G.contracts.forEach((c, i) => {
    const y = 506 + i * 26;
    text(ctx, c.done ? '✅' : '⬜', 28, y, 17, '#fff');
    text(ctx, c.text, 56, y, 16.5, c.done ? '#7fe0a8' : '#eaf6ff', 'left', 600);
    text(ctx, c.done ? `+${c.reward}c` : `${Math.min(c.progress, c.need)}/${c.need} · ${c.reward}c`, 322, y, 15.5, '#ffd94d', 'right', 700);
  });
}

function drawLogCard(ctx) {
  panel(ctx, 986, 122, 280, 196, 0.72);
  text(ctx, '🧾 Catch log', 1000, 148, 19, '#ffe9b0', 'left', 900);
  text(ctx, `Journal ${journalCount()}/12`, 1252, 148, 16, '#bfe9ff', 'right', 700);
  if (!G.log.length) {
    text(ctx, 'Nothing yet — cast a line!', 1000, 178, 16.5, '#cfe9ff', 'left', 600);
    text(ctx, 'Release a fish and it returns', 1000, 202, 16.5, '#cfe9ff', 'left', 600);
    text(ctx, 'bigger. The lake remembers.', 1000, 226, 16.5, '#cfe9ff', 'left', 600);
  }
  G.log.slice(0, 6).forEach((e, i) => {
    const y = 176 + i * 24;
    ctx.fillStyle = RARITY[e.rarity].color; ctx.beginPath(); ctx.arc(1008, y - 5, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${e.returned ? '↩ ' : ''}${e.name} ${e.kg.toFixed(2)}kg`, 1022, y, 16, '#fff', 'left', 600);
    text(ctx, e.kept ? `+${e.coins}c` : 'released', 1252, y, 15.5, e.kept ? '#ffd94d' : '#bfe9ff', 'right', 700);
  });
}

function drawSpotAndBait(ctx) {
  SPOTS.forEach((s, i) => {
    const x = 14 + i * 168, active = G.spot === i;
    ctx.fillStyle = active ? 'rgba(255,201,77,0.92)' : 'rgba(9,26,38,0.72)';
    rr(ctx, x, 742, 160, 44, 11); ctx.fill();
    ctx.strokeStyle = active ? '#fff3cf' : 'rgba(160,220,255,0.35)'; ctx.lineWidth = 1.6;
    rr(ctx, x, 742, 160, 44, 11); ctx.stroke();
    text(ctx, `${s.key}. ${s.name}`, x + 80, 771, 17.5, active ? '#3a2a10' : '#eaf6ff', 'center', 800);
  });
  const bait = BAITS.find((b) => b.id === G.bait);
  panel(ctx, 532, 742, 216, 44, 0.78);
  text(ctx, `${bait.icon} ${bait.name} [Q]`, 640, 771, 17.5, '#ffe9b0', 'center', 800);
  panel(ctx, 1064, 742, 202, 44, 0.78);
  text(ctx, '🛒 Shop [B] · 📖 [J]', 1165, 771, 17.5, '#fff', 'center', 800);
}

function drawChargeBar(ctx) {
  const p = chargeLevel();
  panel(ctx, 440, 592, 400, 74, 0.88);
  text(ctx, 'CAST POWER — release in the gold!', 640, 620, 18, '#ffe9b0', 'center', 900);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, 466, 630, 348, 22, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,217,77,0.85)'; rr(ctx, 466 + 348 * 0.72, 630, 348 * 0.16, 22, 6); ctx.fill();
  const grad = ctx.createLinearGradient(466, 0, 814, 0);
  grad.addColorStop(0, '#7fe0a8'); grad.addColorStop(0.72, '#ffd94d'); grad.addColorStop(1, '#ff8a6b');
  ctx.fillStyle = grad; rr(ctx, 466, 630, Math.max(10, 348 * p), 22, 9); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(466 + 348 * p - 2, 626, 4, 30);
}

function drawFightHud(ctx) {
  const f = G.fight, sp = f.fish.species;
  // Fish card
  panel(ctx, 986, 330, 280, 104, 0.85);
  text(ctx, `${f.fish.returned ? '↩ ' + f.fish.returnName + ' · ' : ''}${sp.name}`, 1000, 358, 20, RARITY[sp.rarity].color, 'left', 900);
  text(ctx, `${f.fish.kg.toFixed(2)} kg · ${RARITY[sp.rarity].label}${f.perfect ? ' · ⚡perfect hook' : ''}`, 1000, 382, 16, '#eaf6ff', 'left', 600);
  text(ctx, 'Stamina', 1000, 406, 15, '#bfe9ff', 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, 1064, 394, 188, 14, 7); ctx.fill();
  ctx.fillStyle = '#6fc3ff'; rr(ctx, 1064, 394, 188 * Math.max(0, f.stamina / f.maxStamina), 14, 7); ctx.fill();
  text(ctx, `${Math.round(f.distance / 9)} m out`, 1252, 428, 15, '#bfe9ff', 'right', 700);
  // Tension gauge (arc)
  const cx = 1126, cy = 640, R = 96;
  panel(ctx, 1006, 500, 240, 196, 0.85);
  text(ctx, 'LINE TENSION', cx, 530, 18, '#ffe9b0', 'center', 900);
  const arc = (from, to, color, width) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI + from * Math.PI, Math.PI + to * Math.PI); ctx.stroke();
  };
  arc(0, 1, 'rgba(255,255,255,0.16)', 22);
  arc(0.3, 0.78, 'rgba(90,220,130,0.95)', 22);          // green band
  arc(0.78, 0.96, 'rgba(255,190,70,0.95)', 22);
  arc(0.96, 1, 'rgba(255,80,80,0.98)', 22);
  const p = Math.min(1, f.tension / 100), a = Math.PI + p * Math.PI;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (R - 6), cy + Math.sin(a) * (R - 6)); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
  const label = f.tension > 96 ? 'SNAPPING!' : f.tension >= 30 && f.tension <= 78 ? 'GREEN ✓' : f.tension < 12 ? 'TOO SLACK' : '';
  text(ctx, `${Math.round(f.tension)}  ${label}`, cx, cy + 42, 21,
    f.tension > 96 ? '#ff9d9d' : '#7fe0a8', 'center', 900);
}

// ---------------- Overlays ----------------
export function drawCaughtCard(ctx) {
  const fish = G.lastCatch; if (!fish) return;
  const sp = fish.species, rc = RARITY[sp.rarity].color;
  ctx.fillStyle = 'rgba(4,16,26,0.45)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 390, 168, 500, 392, 0.94);
  ctx.strokeStyle = rc; ctx.lineWidth = 3.4; rr(ctx, 390, 168, 500, 392, 14); ctx.stroke();
  text(ctx, fish.returned ? `↩ ${fish.returnName} RETURNED!` : '🎉 CAUGHT!', 640, 216, 30, rc, 'center', 900);
  drawFish(ctx, 640, 306, Math.min(330, sp.len * 1.55), sp, 1, G.time * 8, 1, Math.sin(G.time * 2.4) * 0.05);
  text(ctx, sp.name, 640, 402, 38, '#fff', 'center', 900);
  text(ctx, `${RARITY[sp.rarity].label} · ${fish.kg.toFixed(2)} kg${fish.perfectHook ? ' · ⚡ perfect hook' : ''}`, 640, 434, 21, rc, 'center', 800);
  const isNew = !G.journal[sp.id];
  if (isNew) text(ctx, '📖 New species for your journal!', 640, 462, 19, '#7fe0a8', 'center', 800);
  // Buttons
  ctx.fillStyle = '#2f9d5f'; rr(ctx, 430, 484, 190, 56, 13); ctx.fill();
  text(ctx, 'K · KEEP 🪙', 525, 521, 23, '#fff', 'center', 900);
  ctx.fillStyle = '#2e6b9d'; rr(ctx, 660, 484, 190, 56, 13); ctx.fill();
  text(ctx, 'X · RELEASE ↩', 755, 521, 23, '#fff', 'center', 900);
  text(ctx, 'Release: it returns ×1.45 bigger — the lake remembers', 640, 552, 16.5, '#bfe9ff', 'center', 600);
}

export function shopRows() {
  const rows = [];
  for (const item of SHOP) {
    const owned = (G.gear[item.track] || 0) >= item.tier;
    const locked = item.tier > 1 && (G.gear[item.track] || 0) < item.tier - 1;
    rows.push({ kind: 'gear', item, owned, locked, x: 0, y: 0 });
  }
  for (const bait of BAITS.slice(1)) {
    rows.push({ kind: 'bait', item: bait, owned: !!G.ownedBaits[bait.id], locked: false, x: 0, y: 0 });
  }
  rows.forEach((r, i) => { r.x = 196 + (i % 3) * 304; r.y = 184 + Math.floor(i / 3) * 110; r.w = 288; r.h = 100; });
  return rows;
}

export function drawShop(ctx) {
  ctx.fillStyle = 'rgba(4,16,26,0.62)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 164, 96, 952, 584, 0.96);
  text(ctx, '🛒 Dockside Shop', 196, 152, 36, '#ffe9b0', 'left', 900);
  text(ctx, `🪙 ${G.coins}c · the clock waits while you shop · B / Esc to close`, 1084, 152, 19, '#bfe9ff', 'right', 700);
  for (const r of shopRows()) {
    const it = r.item;
    ctx.fillStyle = r.owned ? 'rgba(47,157,95,0.3)' : r.locked ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.1)';
    rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
    ctx.strokeStyle = r.owned ? '#2f9d5f' : 'rgba(160,220,255,0.4)'; ctx.lineWidth = 1.8;
    rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
    const title = r.kind === 'bait' ? `${it.icon} ${it.name}` : it.name;
    text(ctx, title, r.x + 16, r.y + 34, 21, r.locked ? '#8aa4b4' : '#fff', 'left', 900);
    text(ctx, it.blurb, r.x + 16, r.y + 62, 15.5, '#cfe9ff', 'left', 600);
    const tag = r.owned ? (r.kind === 'bait' && G.bait === it.id ? 'EQUIPPED ✓' : 'OWNED ✓')
      : r.locked ? '🔒 buy the tier below first'
      : `${it.price}c — click to ${r.kind === 'bait' ? 'buy & equip' : 'buy'}`;
    text(ctx, tag, r.x + 16, r.y + 90, 17, r.owned ? '#7fe0a8' : G.coins >= it.price ? '#ffd94d' : '#ff9d9d', 'left', 800);
  }
  text(ctx, 'Better gear = longer casts, calmer tension, rarer fish. Bait [Q] changes what bites.', 640, 656, 18, '#bfe9ff', 'center', 600);
}

export function drawJournal(ctx) {
  ctx.fillStyle = 'rgba(4,16,26,0.62)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 124, 92, 1032, 600, 0.96);
  text(ctx, `📖 Species Journal — ${journalCount()} of 12 found`, 156, 142, 34, '#ffe9b0', 'left', 900);
  text(ctx, 'J / Esc to close', 1124, 142, 18, '#bfe9ff', 'right', 700);
  SPECIES.forEach((sp, i) => {
    const x = 156 + (i % 4) * 252, y = 172 + Math.floor(i / 4) * 168;
    const found = G.journal[sp.id];
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; rr(ctx, x, y, 236, 152, 12); ctx.fill();
    ctx.strokeStyle = found ? RARITY[sp.rarity].color : 'rgba(160,220,255,0.25)'; ctx.lineWidth = 2;
    rr(ctx, x, y, 236, 152, 12); ctx.stroke();
    if (found) drawFish(ctx, x + 118, y + 58, Math.min(190, sp.len * 1.05), sp, 1, G.time * 6 + i, 1);
    else drawFish(ctx, x + 118, y + 58, Math.min(190, sp.len * 1.05), { ...sp, body: '#22384a', belly: '#22384a', fin: '#1a2c3c', pattern: 'none' }, 1, 0, 0.9);
    text(ctx, found ? sp.name : '???', x + 118, y + 116, 19, found ? '#fff' : '#8aa4b4', 'center', 900);
    text(ctx, found ? `${RARITY[sp.rarity].label} · best ${found.toFixed(2)} kg` : `${RARITY[sp.rarity].label} · not yet caught`,
      x + 118, y + 140, 15, RARITY[sp.rarity].color, 'center', 700);
  });
}

export function drawTitle(ctx) {
  // The lake is alive behind: title sits top-left, goal card bottom-left,
  // so the first frame already shows water, dock, jumping fish and the goal.
  panel(ctx, 36, 36, 560, 252, 0.82);
  text(ctx, '🎣 Reedlight Lake II', 64, 104, 52, '#ffe9b0', 'left', 900);
  text(ctx, 'One day. Twelve species. A lake that remembers.', 64, 140, 21, '#bfe9ff', 'left', 700);
  const lines = [
    '🖱 Hold to charge the cast — release in the gold',
    '🎯 Hook on the BITE, fast for a ⚡ perfect hook',
    '🧵 Keep tension GREEN; ease off when it runs',
    '↩ Release a fish: it returns ×1.45 bigger',
    '📜 Finish contracts · 🛒 upgrade · 🏅 chase Gold Day',
  ];
  lines.forEach((l, i) => text(ctx, l, 64, 176 + i * 26, 18.5, '#eaf6ff', 'left', 600));
  const pulse = 1 + Math.sin(G.time * 4.4) * 0.03;
  ctx.save(); ctx.translate(316, 352); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#2f9d5f'; rr(ctx, -170, -34, 340, 68, 16); ctx.fill();
  ctx.strokeStyle = '#d8ffe9'; ctx.lineWidth = 3; rr(ctx, -170, -34, 340, 68, 16); ctx.stroke();
  text(ctx, '▶  START THE DAY', 0, 11, 30, '#fff', 'center', 900);
  ctx.restore();
  text(ctx, 'Click or press Enter · 4 minutes, dawn to dusk · mouse + keys', 316, 412, 17, '#eaf6ff', 'center', 700);
}

export function drawEnd(ctx) {
  ctx.fillStyle = 'rgba(4,16,26,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 96, 700, 560, 0.96);
  const medal = [...MEDALS].reverse().find((m) => G.dayValue >= m.at);
  text(ctx, '🌇 Dusk — the lake settles the bill', 640, 158, 36, '#ffe9b0', 'center', 900);
  text(ctx, medal ? `🏅 ${medal.name}!` : 'No medal today — the fish were smarter', 640, 204, 30,
    medal ? medal.color : '#bfe9ff', 'center', 900);
  text(ctx, `Day value ${G.dayValue}c`, 640, 258, 44, '#ffd94d', 'center', 900);
  const rows = [
    ['🐟 Fish caught', `${G.caught}  (kept ${G.kept} · released ${G.released})`],
    ['🏆 Best catch', G.best ? `${G.best.name} — ${G.best.kg.toFixed(2)} kg` : '—'],
    ['📖 Journal', `${journalCount()} of 12 species`],
    ['🔥 Best combo', `×${G.bestCombo} · ⚡ hooks ${G.perfectHooks} · 🎯 casts ${G.perfectCasts}`],
    ['📜 Contracts', `${G.contracts.filter((c) => c.done).length} of 3 done (+${G.stats.contractCoins}c)`],
    ['💔 Lost', `${G.stats.snapped} snapped · ${G.stats.escaped} shook free`],
    ['↩ Still out there', G.returns.length ? G.returns.map((r) => `${r.name} (${r.kg} kg)`).join(', ') : 'the lake keeps no secrets today'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 312 + i * 40;
    text(ctx, k, 356, y, 20, '#bfe9ff', 'left', 700);
    text(ctx, v, 924, y, 20, '#fff', 'right', 800);
  });
  ctx.fillStyle = '#2f9d5f'; rr(ctx, 470, 592, 340, 52, 14); ctx.fill();
  text(ctx, '↻  FISH ANOTHER DAY [Enter]', 640, 627, 22, '#fff', 'center', 900);
}
