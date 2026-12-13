// The fishing itself: charge-and-release casting with a perfect-cast sweet
// spot, depth control, nibble-reading, a perfect-hook timing window, and a
// tension fight with runs, leaps and a stamina bar. Keep pays now (combo
// multiplier on top); release feeds the lake's memory and pays later.

import { G, rand, randRange, rollFish, recordCatch, showToast, showBanner, DAY_SECONDS } from './world.js';
import { SPOTS, WEATHERS, RARITY, rarityRank } from './data.js';
import { splashBurst, sparkleBurst, coinFountain, bubbleTrail, floatText } from './particles.js';
import { sfx } from './audio.js';

export const ROD_TIP = { x: 318, y: 252 };
export const WATER_Y = 352;
let chargePower = 0, chargeDir = 1, reelClickT = 0;

export function rodPower() { return [0, 1, 1.3, 1.6][G.gear.rod]; }
export function reelSpeed() { return [0, 1, 1.25, 1.55][G.gear.reel] * [0, 1, 1.15, 1.3][G.gear.rod]; }
export function strainForgiveness() { return [0, 1, 2, 3.6][G.gear.line]; }
export function tensionCalm() { return [0, 1, 0.65, 0.4][G.gear.reel]; }

export function startCharge() {
  if (G.phase !== 'idle') return;
  G.phase = 'charging'; chargePower = 0; chargeDir = 1; sfx.castCharge();
  G.prompt = 'Release in the GOLD zone for a PERFECT CAST!';
}
export function chargeLevel() { return chargePower; }

export function releaseCast() {
  if (G.phase !== 'charging') return;
  const power = chargePower;
  const perfect = power >= 0.72 && power <= 0.88;
  const drift = WEATHERS[G.weather].drift;
  const dist = (240 + power * 560) * rodPower();
  const x = Math.min(1230, ROD_TIP.x + dist + drift * (0.5 + rand()));
  const depth = Math.min(SPOTS[G.spot].depthMax, 0.18 + power * 0.72);
  G.cast = {
    x, y: WATER_Y + 14 + depth * 300, depth, power, perfect,
    flyT: 0, fromX: ROD_TIP.x, fromY: ROD_TIP.y, waitT: 0,
    biteAt: randRange(2.2, 5.2) / WEATHERS[G.weather].biteRate,
    nibblesLeft: 0, nibbleT: 0, fish: null, bobT: 0,
  };
  G.phase = 'casting'; G.stats.casts++;
  if (perfect) { G.perfectCasts++; floatText(x, WATER_Y - 46, 'PERFECT CAST!', '#ffd94d', 30); }
  sfx.castThrow();
  G.prompt = 'Watch the bobber… nibbles are teases. Hook on the BITE!';
}

export function adjustDepth(delta) {
  if (!G.cast || (G.phase !== 'waiting' && G.phase !== 'nibble')) return;
  G.cast.depth = Math.max(0.05, Math.min(SPOTS[G.spot].depthMax, G.cast.depth + delta));
  G.cast.y = WATER_Y + 14 + G.cast.depth * 300;
  bubbleTrail(G.cast.x, G.cast.y, 5);
  showToast(`Depth ${Math.round(G.cast.depth * 10)} m — deep water, big fish`, '#bfe9ff');
}

function beginBiteSequence() {
  const fish = rollFish(G.cast.depth, G.cast.perfect);
  G.cast.fish = fish;
  G.cast.nibblesLeft = fish.species.nibbles;
  G.cast.nibbleT = randRange(0.5, 1.1);
  G.phase = 'nibble';
}

export function hookAttempt() {
  if (G.phase === 'nibble') {
    // Hooked on a tease: the fish bolts, combo dies.
    splashBurst(G.cast.x, WATER_Y + 16, 0.8);
    floatText(G.cast.x, WATER_Y - 30, 'Too soon! It bolted…', '#ff9d9d', 24);
    sfx.escape(); G.combo = 0; G.cast = null; G.phase = 'idle';
    G.prompt = 'That was only a nibble. Cast again — wait for the BITE!';
    return;
  }
  if (G.phase !== 'bite') return;
  const fish = G.cast.fish;
  const perfect = G.cast.biteAge < 0.28;
  G.fight = {
    fish, perfect, x: G.cast.x, y: G.cast.y,
    stamina: 46 + fish.kg * 13 * fish.species.fight,
    maxStamina: 46 + fish.kg * 13 * fish.species.fight,
    distance: Math.max(120, G.cast.x - ROD_TIP.x),
    tension: 42, strain: 0, slack: 0,
    runT: randRange(1.2, 2.6), running: 0, jumpT: -1, t: 0,
  };
  G.phase = 'fight'; G.stats.bites++;
  splashBurst(G.cast.x, WATER_Y + 14, 1.5);
  if (perfect) { floatText(G.cast.x, WATER_Y - 64, 'PERFECT HOOK! ⚡', '#ffd94d', 32); sfx.perfectHook(); }
  else { floatText(G.cast.x, WATER_Y - 64, 'HOOKED!', '#ffffff', 30); sfx.hook(); }
  G.prompt = 'Hold to reel — keep tension in the GREEN. Ease off when it runs!';
}

export function resolveCatch(kept) {
  if (G.phase !== 'caught' || !G.lastCatch) return;
  const fish = G.lastCatch;
  const payout = recordCatch(fish, kept, fish.perfectHook);
  const cx = 640, cy = 300;
  if (kept) {
    coinFountain(cx, cy + 90, 18); sfx.coin();
    floatText(cx, cy + 130, `+${payout}c${G.combo > 1 ? `  (combo ×${G.combo})` : ''}`, '#ffd94d', 34);
    G.prompt = 'Kept! Cast again — contracts and combos pay extra.';
  } else {
    splashBurst(cx, WATER_Y + 30, 1.6); sfx.release();
    floatText(cx, cy + 130, `Released — returns at ${fish.grownKg} kg. The lake remembers.`, '#bfe9ff', 25);
    G.prompt = 'It will come back bigger. The lake remembers.';
  }
  G.lastCatch = null; G.cast = null; G.fight = null; G.phase = 'idle';
}

function landFish() {
  const f = G.fight, fish = f.fish;
  fish.perfectHook = f.perfect;
  G.lastCatch = fish; G.phase = 'caught';
  splashBurst(430, WATER_Y + 10, 2.1);
  sparkleBurst(640, 290, RARITY[fish.species.rarity].color, rarityRank(fish.species.rarity) >= 2 ? 60 : 30);
  sfx.catchFanfare(rarityRank(fish.species.rarity));
  G.shake = Math.min(9, 2 + fish.kg);
  if (rarityRank(fish.species.rarity) >= 3) G.flash = 0.55;
  if (fish.returned) showBanner(`↩ ${fish.returnName} returned!`, `${fish.species.name} came back at ${fish.kg} kg — the lake remembered.`, '#bfe9ff');
  G.prompt = 'K keep for coins · X release — it returns ×1.45 bigger';
}

function loseFish(reason) {
  const f = G.fight;
  splashBurst(f.x, WATER_Y + 14, 1.4);
  if (reason === 'snap') { sfx.snap(); G.stats.snapped++; floatText(f.x, WATER_Y - 50, 'LINE SNAPPED!', '#ff9d9d', 30); }
  else { sfx.escape(); G.stats.escaped++; floatText(f.x, WATER_Y - 50, 'It shook the hook!', '#ff9d9d', 28); }
  G.combo = 0; G.fight = null; G.cast = null; G.phase = 'idle';
  G.prompt = reason === 'snap' ? 'Too much strain. Stronger line lives in the shop [B].' : 'Too slack while it ran. Keep gentle pressure.';
}

export function updateFishing(dt, reeling) {
  if (G.phase === 'charging') {
    chargePower += chargeDir * dt * 0.85;
    if (chargePower >= 1) { chargePower = 1; chargeDir = -1; }
    if (chargePower <= 0) { chargePower = 0; chargeDir = 1; }
    return;
  }
  if (G.phase === 'casting' && G.cast) {
    G.cast.flyT += dt * 1.7;
    if (G.cast.flyT >= 1) {
      G.phase = 'waiting';
      splashBurst(G.cast.x, WATER_Y + 14, 0.9); sfx.splash(false);
      if (G.cast.perfect) sparkleBurst(G.cast.x, WATER_Y + 6, '#ffd94d', 18);
    }
    return;
  }
  if (G.phase === 'waiting' && G.cast) {
    G.cast.waitT += dt; G.cast.bobT += dt;
    if (rand() < dt * 0.7) bubbleTrail(G.cast.x + randRange(-40, 40), G.cast.y, 2);
    if (G.cast.waitT >= G.cast.biteAt) beginBiteSequence();
    return;
  }
  if (G.phase === 'nibble' && G.cast) {
    G.cast.bobT += dt; G.cast.nibbleT -= dt;
    if (G.cast.nibbleT <= 0) {
      if (G.cast.nibblesLeft > 0) {
        G.cast.nibblesLeft--; G.cast.nibbleT = randRange(0.55, 1.25);
        G.cast.dip = 1; sfx.nibble();
        floatText(G.cast.x, WATER_Y - 26, '…tap', '#cfe9ff', 19);
      } else {
        G.phase = 'bite'; G.cast.biteAge = 0; G.cast.dip = 2.4;
        splashBurst(G.cast.x, WATER_Y + 14, 1.3); sfx.bite();
        G.prompt = 'BITE! Click / Space NOW — fast hook = perfect!';
      }
    }
    if (G.cast.dip) G.cast.dip = Math.max(0, G.cast.dip - dt * 3.2);
    return;
  }
  if (G.phase === 'bite' && G.cast) {
    G.cast.biteAge += dt; G.cast.bobT += dt;
    if (G.cast.dip) G.cast.dip = Math.max(0, G.cast.dip - dt * 2);
    if (G.cast.biteAge > 1.15) {
      floatText(G.cast.x, WATER_Y - 40, 'It spat the hook…', '#ff9d9d', 24);
      sfx.escape(); G.combo = 0; G.cast = null; G.phase = 'idle';
      G.prompt = 'Too slow. The BITE window is short — stay ready.';
    }
    return;
  }
  if (G.phase === 'fight' && G.fight) updateFight(dt, reeling);
}

function updateFight(dt, reeling) {
  const f = G.fight, sp = f.fish.species;
  f.t += dt;
  // The fish decides: cruise, run (tension spike), or leap.
  f.runT -= dt;
  if (f.runT <= 0 && f.jumpT < 0) {
    const roll = rand();
    if (roll < 0.3 && f.stamina > f.maxStamina * 0.25) { f.jumpT = 0; sfx.jump(); splashBurst(f.x, WATER_Y + 12, 1.8); }
    else if (roll < 0.75) { f.running = randRange(0.7, 1.5); }
    f.runT = randRange(1.4, 3.1) / sp.fight;
  }
  if (f.jumpT >= 0) {
    f.jumpT += dt * 1.5;
    if (f.jumpT >= 1) { f.jumpT = -1; splashBurst(f.x, WATER_Y + 12, 2); sfx.splash(true); }
  }
  const current = SPOTS[G.spot].current;
  let tensionDelta = -19 * tensionCalm();                       // line relaxes
  if (reeling) tensionDelta += 45 * tensionCalm();
  if (f.running > 0) { f.running -= dt; tensionDelta += 25 * sp.fight; f.distance += 46 * dt; }
  tensionDelta += current * 7;
  f.tension = Math.max(0, Math.min(118, f.tension + tensionDelta * dt));
  if (reeling && f.tension < 92) {
    f.distance -= 74 * reelSpeed() * dt;
    f.stamina -= (9 + f.tension * 0.16) * dt;
    reelClickT -= dt; if (reelClickT <= 0) { reelClickT = 0.09; sfx.reelClick(); }
    if (rand() < dt * 6) bubbleTrail(f.x, f.y, 2);
  } else if (!reeling) {
    f.stamina -= 2.2 * dt;                                       // it tires slowly
    f.distance += (f.running > 0 ? 30 : 7) * dt;
  }
  if (f.tension > 96) {
    f.strain += dt;
    if (rand() < dt * 4) sfx.strain();
    G.shake = Math.max(G.shake, 3);
    if (f.strain > 0.85 * strainForgiveness()) { loseFish('snap'); return; }
  } else f.strain = Math.max(0, f.strain - dt * 1.6);
  if (f.tension < 9 && f.running > 0) {
    f.slack += dt;
    if (f.slack > 0.9) { loseFish('shake'); return; }
  } else f.slack = Math.max(0, f.slack - dt * 2);
  f.distance = Math.max(56, Math.min(980, f.distance));
  f.x = ROD_TIP.x + f.distance;
  f.y = WATER_Y + 26 + Math.sin(f.t * 2.3) * 26 + Math.min(190, f.fish.kg * 16);
  if (f.stamina <= 0 || f.distance <= 60) landFish();
}

export function daySecondsLeft() { return Math.max(0, DAY_SECONDS * (1 - G.dayT)); }
