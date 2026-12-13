// Reedlight Lake II — the lake's catalogue: twelve species, three spots,
// four baits, a nine-item dockside shop and the day's contracts. Every fish
// has a look, a depth band, feeding hours, a favourite bait, a nibble
// signature and a fight of its own; rarity runs common to legendary.

export const RARITY = {
  common:    { label: 'Common',    color: '#b8c9d4', mult: 1 },
  uncommon:  { label: 'Uncommon',  color: '#7fe0a8', mult: 1.6 },
  rare:      { label: 'Rare',      color: '#6fc3ff', mult: 2.6 },
  epic:      { label: 'Epic',      color: '#c99aff', mult: 4.2 },
  legendary: { label: 'LEGENDARY', color: '#ffd94d', mult: 7 },
};

// hours: [from,to] in day fraction (0 dawn, 1 dusk). depth: 0 surface..1 deep.
export const SPECIES = [
  { id:'minnow',  name:'Reed Minnow',     rarity:'common',    body:'#c8d6c0', belly:'#f2f5e6', fin:'#8fae7d', pattern:'stripe', spots:[0,1,2], depth:[0.05,0.35], hours:[0,1],       bait:'worm',   kg:[0.08,0.4],  coinsPerKg:14,  fight:0.25, nibbles:1, len:52 },
  { id:'perch',   name:'Sunny Perch',     rarity:'common',    body:'#f2b04e', belly:'#ffe9bd', fin:'#d97b2e', pattern:'bars',   spots:[0,2],   depth:[0.15,0.5],  hours:[0.05,0.8],  bait:'worm',   kg:[0.2,0.9],   coinsPerKg:22,  fight:0.4,  nibbles:2, len:74 },
  { id:'bluegill',name:'Bluegill',        rarity:'common',    body:'#5f8fce', belly:'#d9ecff', fin:'#3c639e', pattern:'spots',  spots:[0,2],   depth:[0.2,0.55],  hours:[0.1,0.9],   bait:'corn',   kg:[0.25,1.1],  coinsPerKg:26,  fight:0.45, nibbles:2, len:78 },
  { id:'trout',   name:'Rainbow Trout',   rarity:'uncommon',  body:'#7fb069', belly:'#ffe3ec', fin:'#4e7d46', pattern:'rainbow',spots:[1,2],   depth:[0.25,0.6],  hours:[0,0.45],    bait:'lure',   kg:[0.5,2.2],   coinsPerKg:38,  fight:0.65, nibbles:2, len:104 },
  { id:'bass',    name:'Largemouth Bass', rarity:'uncommon',  body:'#5d8a4a', belly:'#eef3d8', fin:'#3f6331', pattern:'stripe', spots:[0,1,2], depth:[0.3,0.7],   hours:[0.15,0.95], bait:'lure',   kg:[0.8,3.4],   coinsPerKg:44,  fight:0.8,  nibbles:3, len:122 },
  { id:'catfish', name:'Channel Catfish', rarity:'uncommon',  body:'#6b7f8e', belly:'#e8eef2', fin:'#46586a', pattern:'whiskers',spots:[1,2],  depth:[0.65,1],    hours:[0.45,1],    bait:'shrimp', kg:[1.2,5.5],   coinsPerKg:40,  fight:0.9,  nibbles:1, len:140 },
  { id:'pike',    name:'Northern Pike',    rarity:'rare',      body:'#4e7d5a', belly:'#f4f1d6', fin:'#c96f3b', pattern:'spots',  spots:[0,1],   depth:[0.35,0.75], hours:[0.1,0.7],   bait:'lure',   kg:[1.5,6.5],   coinsPerKg:58,  fight:1.15, nibbles:1, len:168 },
  { id:'carp',    name:'Moon Carp',       rarity:'rare',      body:'#b8a6d9', belly:'#f3edff', fin:'#7d68b0', pattern:'scales', spots:[0,1],   depth:[0.5,0.9],   hours:[0.6,1],     bait:'corn',   kg:[2,7],       coinsPerKg:62,  fight:1.0,  nibbles:4, len:152 },
  { id:'eel',     name:'Ember Eel',       rarity:'epic',      body:'#8e3b2f', belly:'#ffb37a', fin:'#5e241b', pattern:'glow',   spots:[1],     depth:[0.75,1],    hours:[0.7,1],     bait:'shrimp', kg:[1,4],       coinsPerKg:110, fight:1.3,  nibbles:3, len:190 },
  { id:'koi',     name:'Golden Koi',      rarity:'epic',      body:'#ffb52e', belly:'#fff3cf', fin:'#ff8a3d', pattern:'scales', spots:[2],     depth:[0.2,0.55],  hours:[0.65,1],    bait:'corn',   kg:[1.5,5],     coinsPerKg:130, fight:1.1,  nibbles:4, len:146 },
  { id:'sturgeon',name:'Crystal Sturgeon',rarity:'epic',      body:'#a8d8ea', belly:'#ffffff', fin:'#6fa8c9', pattern:'plates', spots:[1],     depth:[0.8,1],     hours:[0.3,0.9],   bait:'shrimp', kg:[4,11],      coinsPerKg:105, fight:1.45, nibbles:2, len:205 },
  { id:'king',    name:'The Old King',    rarity:'legendary', body:'#2e4a3a', belly:'#d8c98a', fin:'#c9a227', pattern:'crown',  spots:[1],     depth:[0.85,1],    hours:[0.8,1],     bait:'lure',   kg:[6,12],      coinsPerKg:180, fight:1.8,  nibbles:5, len:240 },
];

export const SPOTS = [
  { id:'shallows', name:'Reed Shallows', key:'1', current:0.15, depthMax:0.6,  blurb:'Warm, bright, busy with small fish.' },
  { id:'channel',  name:'Deep Channel',  key:'2', current:0.55, depthMax:1,    blurb:'Cold and dark. The big ones cruise here.' },
  { id:'pier',     name:'Old Pier',      key:'3', current:0.3,  depthMax:0.8,  blurb:'Lantern light. Koi at dusk, if you are lucky.' },
];

export const BAITS = [
  { id:'worm',   name:'Garden Worm',  icon:'🪱', price:0,  blurb:'Honest. Everything nibbles it.' },
  { id:'corn',   name:'Sweet Corn',   icon:'🌽', price:30, blurb:'Carp, koi and bluegill love it.' },
  { id:'lure',   name:'Copper Lure',  icon:'🪝', price:60, blurb:'Predators strike it hard.' },
  { id:'shrimp', name:'River Shrimp', icon:'🦐', price:90, blurb:'Deep fish rise for shrimp.' },
];

// Three gear tracks, three tiers each. Effects are read by fishing.js.
export const SHOP = [
  { id:'rod2', track:'rod',  tier:2, name:'Willow Rod',      price:60,  blurb:'Cast 30% further, reel 25% faster.' },
  { id:'rod3', track:'rod',  tier:3, name:'Carbon Pro Rod',  price:160, blurb:'Cast 60% further, reel 55% faster.' },
  { id:'line2',track:'line', tier:2, name:'Braided Line',    price:50,  blurb:'Forgives full strain twice as long.' },
  { id:'line3',track:'line', tier:3, name:'Titan Line',      price:150, blurb:'Nearly unbreakable. Holds legends.' },
  { id:'reel2',track:'reel', tier:2, name:'Smooth Reel',     price:55,  blurb:'Tension settles 35% calmer.' },
  { id:'reel3',track:'reel', tier:3, name:'Tournament Reel', price:145, blurb:'Tension settles 60% calmer.' },
  { id:'hat',  track:'hat',  tier:1, name:'Lucky Hat',       price:80,  blurb:'Rare fish find your hook +50%.' },
  { id:'lantern',track:'lantern',tier:1,name:'Pier Lantern',price:70,  blurb:'Dusk lasts longer; koi come closer.' },
  { id:'cooler',track:'cooler',tier:1,name:'Ice Cooler',     price:65,  blurb:'Every kept fish pays +25%.' },
];

// The day's three contracts — small goals that pay bonus coins.
export const CONTRACT_POOL = [
  { id:'c_perch', text:'Catch 3 Sunny Perch',        need:3, species:'perch',   reward:60 },
  { id:'c_bass',  text:'Land a Bass over 2 kg',      need:1, species:'bass', minKg:2, reward:90 },
  { id:'c_rare',  text:'Catch any Rare-or-better',   need:1, rarityMin:'rare', reward:120 },
  { id:'c_five',  text:'Keep 5 fish today',          need:5, anyKept:true, reward:70 },
  { id:'c_rel',   text:'Release 2 fish to grow',     need:2, anyReleased:true, reward:80 },
  { id:'c_deep',  text:'Catch 2 fish in Deep Channel',need:2, spot:1, reward:85 },
  { id:'c_combo', text:'Reach a ×4 combo',           need:4, combo:true, reward:100 },
  { id:'c_big',   text:'Land any fish over 4 kg',    need:1, minKg:4, reward:130 },
];

// Day-value medal tiers — the score goal, always on screen.
export const MEDALS = [
  { name:'Bronze Day', at:180,  color:'#d08a4e' },
  { name:'Silver Day', at:420,  color:'#cfd8e3' },
  { name:'Gold Day',   at:800,  color:'#ffd94d' },
  { name:'Legend Day', at:1400, color:'#c99aff' },
];

export const WEATHERS = {
  clear:  { name:'Clear',       icon:'☀', biteRate:1,   drift:0,    blurb:'Calm water.' },
  breeze: { name:'Breeze',      icon:'🍃', biteRate:1.15, drift:26,  blurb:'Casts drift with the wind.' },
  rain:   { name:'Rain shower', icon:'🌧', biteRate:1.55, drift:8,   blurb:'Rain wakes the fish — bites come fast!' },
  golden: { name:'Golden hour', icon:'🌇', biteRate:1.3,  drift:0,   blurb:'Rare fish cruise in the last light.' },
};

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }
export function rarityRank(r) { return ['common','uncommon','rare','epic','legendary'].indexOf(r); }
