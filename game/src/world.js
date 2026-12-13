// The world: one fishing day, dawn to dusk in four real minutes. Holds all
// game state, the clock, shifting weather, the three daily contracts, the
// species journal, the catch log — and the lake's memory: released fish grow
// and come back bigger, with a name the lake gave them.

import { SPECIES, SPOTS, BAITS, CONTRACT_POOL, WEATHERS, rarityRank } from './data.js';

export const DAY_SECONDS = 240;
export const RETURN_NAMES = ['Old Scar', 'Bubbles', 'The Landlord', 'Sir Splash', 'Granny', 'Lucky', 'Moonpie', 'Captain'];

let seed = 7;
export function setSeed(n) { seed = n >>> 0 || 7; }
export function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
export function randRange(a, b) { return a + rand() * (b - a); }
export function pickWeighted(items) {
  let total = 0; for (const it of items) total += it.w;
  let r = rand() * total;
  for (const it of items) { r -= it.w; if (r <= 0) return it; }
  return items[items.length - 1];
}

export const G = {};
export function resetDay() {
  Object.assign(G, {
    screen: 'title',           // title | play | end
    overlay: null,             // shop | journal | pause
    phase: 'idle',             // idle|charging|casting|waiting|nibble|bite|fight|caught
    time: 0, dayT: 0.04, frozen: false,
    spot: 0, bait: 'worm', ownedBaits: { worm: true },
    gear: { rod: 1, line: 1, reel: 1, hat: 0, lantern: 0, cooler: 0 },
    coins: 40, dayValue: 0, caught: 0, kept: 0, released: 0,
    combo: 0, bestCombo: 0, perfectHooks: 0, perfectCasts: 0,
    log: [], journal: {}, best: null,
    contracts: [], weather: 'clear', weatherTimer: 55,
    returns: [],              // the lake remembers: {speciesId, kg, name, readyAt}
    ambientFish: [], birds: [], clouds: [], fireflies: [],
    prompt: '', toast: null, banner: null,
    cast: null, fight: null, lastCatch: null,
    tutorialStep: 0, shake: 0, flash: 0,
    stats: { casts: 0, bites: 0, snapped: 0, escaped: 0, contractCoins: 0 },
  });
  const pool = [...CONTRACT_POOL];
  G.contracts = [];
  for (let i = 0; i < 3; i++) {
    const c = pool.splice(Math.floor(rand() * pool.length), 1)[0];
    G.contracts.push({ ...c, progress: 0, done: false });
  }
  for (let i = 0; i < 9; i++) G.ambientFish.push(spawnAmbientFish(true));
  for (let i = 0; i < 6; i++) G.clouds.push({ x: rand() * 1400 - 60, y: 40 + rand() * 130, s: 0.6 + rand() * 1.1, v: 4 + rand() * 7 });
  for (let i = 0; i < 26; i++) G.fireflies.push({ x: rand() * 1280, y: 300 + rand() * 320, p: rand() * 6.28 });
  return G;
}

export function spawnAmbientFish(anywhere = false) {
  const sp = SPECIES[Math.floor(rand() * 8)];
  return {
    species: sp, x: anywhere ? 380 + rand() * 860 : (rand() < 0.5 ? 340 : 1290),
    y: 400 + rand() * 300, dir: rand() < 0.5 ? 1 : -1,
    speed: 14 + rand() * 30, phase: rand() * 6.28, scale: 0.34 + rand() * 0.34,
    jumpAt: G.time + 6 + rand() * 26, jumpT: -1,
  };
}

export function phaseName(dayT) {
  if (dayT < 0.16) return 'Dawn';
  if (dayT < 0.42) return 'Morning';
  if (dayT < 0.62) return 'Midday';
  if (dayT < 0.84) return 'Afternoon';
  return 'Dusk';
}
export function clockText(dayT) {
  const mins = 360 + dayT * 780; // 06:00 -> 19:00
  const h = Math.floor(mins / 60), m = Math.floor(mins % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function updateWeather(dt) {
  G.weatherTimer -= dt;
  if (G.weatherTimer > 0) return;
  G.weatherTimer = 42 + rand() * 30;
  if (G.dayT > 0.82) { setWeather('golden'); return; }
  const roll = rand();
  setWeather(roll < 0.45 ? 'clear' : roll < 0.72 ? 'breeze' : 'rain');
}
export function setWeather(w) {
  if (G.weather === w) return;
  G.weather = w;
  showToast(`${WEATHERS[w].icon} ${WEATHERS[w].name} — ${WEATHERS[w].blurb}`, '#bfe9ff');
}

export function showToast(text, color = '#ffffff') { G.toast = { text, color, life: 0, ttl: 3.4 }; }
export function showBanner(title, sub, color = '#ffd94d') { G.banner = { title, sub, color, life: 0, ttl: 2.6 }; }

// Which fish is down there? Weighted by spot, hour, depth, bait, weather,
// gear — and by the lake's memory: a grown returnee outbids everyone.
export function rollFish(castDepth, perfectCast) {
  const ready = G.returns.filter((r) => G.dayT >= r.readyAt);
  if (ready.length && rand() < 0.55) {
    const r = ready[0];
    G.returns.splice(G.returns.indexOf(r), 1);
    const sp = SPECIES.find((s) => s.id === r.speciesId);
    return { species: sp, kg: r.kg, returned: true, returnName: r.name };
  }
  const options = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(G.spot)) continue;
    const inHours = G.dayT >= sp.hours[0] - 0.06 && G.dayT <= sp.hours[1] + 0.06;
    if (!inHours) continue;
    const midDepth = (sp.depth[0] + sp.depth[1]) / 2;
    let w = 100 / (1 + rarityRank(sp.rarity) * 2.6);
    w *= Math.max(0.12, 1 - Math.abs(castDepth - midDepth) * 1.7);       // depth match
    if (sp.bait === G.bait) w *= 2.4;                                     // favourite bait
    if (G.weather === 'golden' && rarityRank(sp.rarity) >= 2) w *= 2.1;   // golden hour
    if (G.weather === 'rain' && sp.id === 'catfish') w *= 2;
    if (perfectCast && rarityRank(sp.rarity) >= 1) w *= 1.9;              // perfect cast
    if (G.gear.hat && rarityRank(sp.rarity) >= 2) w *= 1.5;               // lucky hat
    if (G.gear.lantern && sp.id === 'koi') w *= 1.8;                      // pier lantern
    options.push({ sp, w });
  }
  if (!options.length) options.push({ sp: SPECIES[0], w: 1 });
  const sp = pickWeighted(options).sp;
  const kg = sp.kg[0] + Math.pow(rand(), 1.6) * (sp.kg[1] - sp.kg[0]);
  return { species: sp, kg: Math.round(kg * 100) / 100, returned: false };
}

export function fishValue(fish) {
  let v = fish.kg * fish.species.coinsPerKg;
  if (fish.returned) v *= 1.5;                       // the lake pays interest
  if (G.gear.cooler) v *= 1.25;
  return Math.max(1, Math.round(v));
}

// Record a landed fish: journal, log, combo, contracts. Returns coin payout
// for a kept fish (combo multiplier applied), 0 for a release.
export function recordCatch(fish, kept, perfect) {
  const sp = fish.species;
  G.caught++;
  G.journal[sp.id] = Math.max(G.journal[sp.id] || 0, fish.kg);
  if (!G.best || fish.kg > G.best.kg) G.best = { name: sp.name, kg: fish.kg };
  if (perfect) { G.combo++; G.perfectHooks++; } else G.combo = Math.max(G.combo, 1);
  G.bestCombo = Math.max(G.bestCombo, G.combo);
  const mult = 1 + Math.min(9, G.combo - 1) * 0.15;
  let payout = 0;
  if (kept) {
    G.kept++;
    payout = Math.round(fishValue(fish) * mult);
    G.coins += payout; G.dayValue += payout;
  } else {
    G.released++;
    const grown = Math.round(fish.kg * 1.45 * 100) / 100;
    G.returns.push({
      speciesId: sp.id, kg: grown,
      name: RETURN_NAMES[Math.floor(rand() * RETURN_NAMES.length)],
      readyAt: Math.min(0.97, G.dayT + 0.10 + rand() * 0.08),
    });
    fish.grownKg = grown;
  }
  G.log.unshift({ name: sp.name, kg: fish.kg, coins: payout, kept, rarity: sp.rarity, returned: !!fish.returned });
  if (G.log.length > 7) G.log.pop();
  checkContracts(fish, kept);
  return payout;
}

function checkContracts(fish, kept) {
  for (const c of G.contracts) {
    if (c.done) continue;
    let hit = false;
    if (c.species && fish.species.id === c.species && (!c.minKg || fish.kg >= c.minKg)) hit = true;
    if (c.rarityMin && rarityRank(fish.species.rarity) >= rarityRank(c.rarityMin)) hit = true;
    if (c.anyKept && kept) hit = true;
    if (c.anyReleased && !kept) hit = true;
    if (c.spot !== undefined && G.spot === c.spot) hit = true;
    if (c.minKg && !c.species && fish.kg >= c.minKg) hit = true;
    if (c.combo) { c.progress = Math.max(c.progress, G.combo); hit = false; }
    if (hit) c.progress++;
    if (c.progress >= c.need) {
      c.done = true; G.coins += c.reward; G.dayValue += c.reward;
      G.stats.contractCoins += c.reward;
      showBanner('📜 Contract complete!', `${c.text}  +${c.reward}c`, '#7fe0a8');
    }
  }
}

export function journalCount() { return Object.keys(G.journal).length; }
export function spotName() { return SPOTS[G.spot].name; }
export function baitName() { return BAITS.find((b) => b.id === G.bait).name; }
