# Reedlight Lake II — a fishing day on a lake that remembers

[![Make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Rank](https://make.fun/badge/best-fishing-game-20261213-1200/Namskuy/best-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Reward](https://make.fun/badge/best-fishing-game-20261213-1200/Namskuy/best-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

One day. Twelve species. A lake that remembers.

Reedlight Lake II is a complete 2D canvas fishing game that runs offline in
a desktop browser from static files — no network requests, no vendored
engine, all art drawn in code, all sound synthesised with WebAudio (a
pentatonic dockside loop over lake ambience). You play one fishing day,
dawn to dusk in four real minutes, and the lake settles the bill at the end.

## How it plays

- **Cast**: hold the mouse to charge, release in the **gold zone** for a
  PERFECT CAST (rare fish notice). Wind drifts your cast; scroll or W/S
  sets the depth — deep water holds big fish.
- **Read the bobber**: each species nibbles with its own signature — a
  minnow taps once, The Old King taps five times. Hooking on a nibble
  scares it off. Hook on the real **BITE**, fast, for a ⚡ PERFECT HOOK.
- **Fight**: hold to reel and keep line tension in the **green band** of
  the gauge. Fish run (tension spikes — ease off), leap clear of the water,
  and tire as their stamina drains. Too much strain snaps the line; too
  slack while it runs and it shakes the hook.
- **Keep or release**: keeping pays coins, multiplied by your **combo
  streak** of perfect hooks. Releasing is an investment: the fish grows
  ×1.45, earns a name, and **comes back later in the day** — the lake
  remembers, and pays 1.5× for a returned fish.
- **Twelve species**, common to legendary (Reed Minnow → The Old King),
  each with its own look, depth band, feeding hours, favourite bait,
  nibble pattern and fight. Your **journal [J]** tracks the collection.
- **Three spots** (1/2/3): Reed Shallows, Deep Channel, Old Pier.
  **Four baits** (Q): worm, sweet corn, copper lure, river shrimp.
  **Weather** rolls through: breeze drifts casts, rain wakes the fish,
  golden hour brings the rare ones cruising.
- **Contracts**: three daily goals (catch 3 perch, land a 4 kg fish…)
  pay bonus coins. **Medals**: Bronze/Silver/Gold/Legend Day by day value.
- **Dockside shop [B]**: nine upgrades — three rod tiers, three line
  tiers, three reel tiers, lucky hat, pier lantern, ice cooler — plus bait.
- **Dusk ends the day** with a summary: day value, medal, best catch,
  journal, contracts, and the named fish still out there, growing.

## Controls

- Mouse: hold to charge cast / hold to reel · click to hook, buy, keep
- Space: hook / reel · Enter: start
- 1 / 2 / 3: fishing spot · Q: bait · W/S or scroll: depth
- B: shop · J: journal · K: keep · X: release
- P: pause · M: mute · R: restart

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Files

- `game/index.html` — the page; `game/src/` — one module per job:
  `data.js` (12 species, spots, baits, shop, contracts, medals, weather),
  `world.js` (the day, weather, contracts, journal, the lake's memory),
  `fishing.js` (cast, nibble, bite, tension fight), `render.js` (all
  drawing: sky, water, dock, angler, fish, HUD, overlays),
  `particles.js` (splashes, sparkles, coin fountains, floating text),
  `audio.js` (synth music + effects), `main.js` (boot, input, loop)
- `screenshots/` — four real renders of the running game
- `main.ts` — the entry program (Node 22, stdlib only): copies `game/` and
  `screenshots/` to `/output` and writes `/output/dossier.json`
- `play-test.mjs` / `take-shots.mjs` — headless-Chrome verification tools

Built for the [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200)
bounty on make.fun, as @namskuy. Original game, art, sounds and names.
