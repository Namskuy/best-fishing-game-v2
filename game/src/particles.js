// Juice: splash droplets, expanding ripples, sparkle bursts, coin fountains,
// floating score text, rain streaks and fireflies. One pooled array, drawn
// by render.js; every event in the game throws some of these.

export const particles = [];
export const floaters = [];
export const ripples = [];

export function splashBurst(x, y, power = 1, color = '#dff4ff') {
  const n = Math.round(26 * power);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
    const sp = (90 + Math.random() * 240) * power;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 640,
      life: 0, ttl: 0.55 + Math.random() * 0.5, r: 1.6 + Math.random() * 3.2, color, kind: 'drop' });
  }
  ripples.push({ x, y, r: 6, vr: 130 * power, life: 0, ttl: 1.1 });
  ripples.push({ x, y, r: 2, vr: 80 * power, life: 0, ttl: 1.4 });
}

export function sparkleBurst(x, y, color = '#ffd94d', n = 34) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 190;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, g: 130,
      life: 0, ttl: 0.7 + Math.random() * 0.8, r: 1.8 + Math.random() * 3, color, kind: 'spark' });
  }
}

export function coinFountain(x, y, n = 16) {
  for (let i = 0; i < n; i++) {
    particles.push({ x: x + (Math.random() - 0.5) * 30, y,
      vx: (Math.random() - 0.5) * 160, vy: -180 - Math.random() * 190, g: 520,
      life: 0, ttl: 0.9 + Math.random() * 0.5, r: 5 + Math.random() * 3, color: '#ffd94d', kind: 'coin' });
  }
}

export function bubbleTrail(x, y, n = 8) {
  for (let i = 0; i < n; i++) {
    particles.push({ x: x + (Math.random() - 0.5) * 36, y: y + Math.random() * 16,
      vx: (Math.random() - 0.5) * 22, vy: -34 - Math.random() * 44, g: -60,
      life: 0, ttl: 0.8 + Math.random() * 0.7, r: 1.5 + Math.random() * 3.4, color: '#cfeeff', kind: 'bubble' });
  }
}

export function floatText(x, y, text, color = '#ffffff', size = 26) {
  floaters.push({ x, y, text, color, size, life: 0, ttl: 1.7 });
}

export function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.life += dt;
    if (p.life >= p.ttl) { particles.splice(i, 1); continue; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i]; r.life += dt; r.r += r.vr * dt; r.vr *= (1 - 1.6 * dt);
    if (r.life >= r.ttl) ripples.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i]; f.life += dt; f.y -= 42 * dt;
    if (f.life >= f.ttl) floaters.splice(i, 1);
  }
}

export function drawParticles(ctx) {
  for (const r of ripples) {
    const a = 0.55 * (1 - r.life / r.ttl);
    ctx.strokeStyle = `rgba(220,244,255,${a.toFixed(3)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of particles) {
    const a = 1 - p.life / p.ttl;
    ctx.globalAlpha = Math.max(0, a);
    if (p.kind === 'coin') {
      ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b8860b'; ctx.font = `bold ${p.r + 2}px system-ui`; ctx.textAlign = 'center';
      ctx.fillText('c', p.x, p.y + p.r * 0.55);
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life * 7);
      ctx.fillRect(-p.r, -p.r * 0.32, p.r * 2, p.r * 0.64);
      ctx.fillRect(-p.r * 0.32, -p.r, p.r * 0.64, p.r * 2); ctx.restore();
    } else if (p.kind === 'bubble') {
      ctx.strokeStyle = p.color; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const f of floaters) {
    const a = f.life < 0.15 ? f.life / 0.15 : 1 - Math.max(0, (f.life - f.ttl + 0.45) / 0.45);
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.font = `900 ${f.size}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,24,36,0.85)';
    ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
