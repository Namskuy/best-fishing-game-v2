// Reedlight Lake II — the entry program (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library, no
// network request). This program hands it in: it copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output directory is never chmodded here: in the grader it arrives as
// a mount the program does not own, and touching its mode fails the run.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// A quick pre-flight so a missing game/ or an empty screenshots/ fails here,
// loudly, instead of deep inside the dossier builder.
const gameDir = join(here, 'game');
if (!existsSync(join(gameDir, 'index.html'))) {
  console.error('main.ts: game/index.html is missing — nothing to hand in.');
  process.exit(1);
}
const shotNames = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.')).sort()
  : [];
if (shotNames.length < 3 || shotNames.length > 4) {
  console.error(`main.ts: screenshots/ holds ${shotNames.length} images (the gate wants 3 or 4).`);
  process.exit(1);
}
for (const name of shotNames) {
  const size = statSync(join(here, 'screenshots', name)).size;
  if (size > 262144) {
    console.error(`main.ts: screenshots/${name} is ${size} bytes (cap 262144).`);
    process.exit(1);
  }
}

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) total += countFiles(path);
    else if (entry.isFile()) total += 1;
  }
  return total;
}

if (process.exitCode !== 1) {
  const dossierBytes = statSync(join(out, 'dossier.json')).size;
  const handedShots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).length;
  if (handedShots !== shotNames.length) {
    console.error(`main.ts: screenshots copy lost files (${handedShots} of ${shotNames.length} in /output).`);
    process.exitCode = 1;
  } else {
    console.log(`main.ts: handed in ${countFiles(join(out, 'game'))} game files + ${handedShots} screenshots (${shotNames.join(', ')}), dossier.json ${dossierBytes} bytes (cap 1572864).`);
  }
}
