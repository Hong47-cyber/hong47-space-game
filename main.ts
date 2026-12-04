// EMBER REACH — entry best-space-exploration-game-20261204-1200 (Node 22, stdlib saja).
// Menyalin game/ + screenshots/ dari samping file ini ke /output, lalu menulis
// /output/dossier.json dengan library make.fun yang di-vendor.
// Di luar grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Cap scorer (lihat RULES.txt bagian "The gate"): hanya text_max_bytes yang
// membentuk byte dossier; sisanya menolak entry yang scorer akan tolak.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countTree(dir) {
  let files = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) {
        files++;
        bytes += lstatSync(path).size;
      }
    }
  }
  return { files, bytes };
}

try {
  const game = countTree(join(out, 'game'));
  if (game.files > caps.game_max_files) {
    throw new Error(`game/ holds ${game.files} files (max ${caps.game_max_files})`);
  }
  if (game.bytes > caps.game_max_bytes) {
    throw new Error(`game/ is ${game.bytes} bytes (max ${caps.game_max_bytes})`);
  }
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`EMBER REACH build OK: game/ ${game.files} files, dossier.json written to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
  } else {
    console.error(`main.ts: ${err.message}`);
  }
  process.exitCode = 1;
}
