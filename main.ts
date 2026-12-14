// BRINEWARD COMMAND hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file — resolved through
// import.meta.url, never the working directory — into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes
// dossier.json there with the vendored buildDossier. It never writes next
// to itself, never shells out and never touches the network, and two runs
// produce identical bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

for (const dir of ['game', 'screenshots']) {
  if (!existsSync(join(here, dir))) fail(`${dir}/ is missing beside main.ts`);
}
const indexPath = join(here, 'game', 'index.html');
if (!existsSync(indexPath)) fail('game/index.html is missing; it is the page a browser opens');
const indexBytes = statSync(indexPath).size;
if (indexBytes > 1048576) fail(`game/index.html is ${indexBytes} bytes; the cap is 1048576`);
const gameEntries = readdirSync(join(here, 'game'), { recursive: true }).length;
if (gameEntries > 993) fail(`game/ holds ${gameEntries} entries; the cap is 993`);
const shots = readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
if (shots.length < 3 || shots.length > 4) {
  fail(`screenshots/ holds ${shots.length} images; the gate wants 3 or 4`);
}
for (const name of shots) {
  const bytes = statSync(join(here, 'screenshots', name)).size;
  if (bytes > 262144) fail(`screenshots/${name} is ${bytes} bytes; the cap is 262144`);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const bytes = Buffer.byteLength(dossier);
  if (bytes > 1572864) fail(`dossier.json is ${bytes} bytes; the cap is 1572864`);
  console.log(`Brineward Command handed in: game/, ${shots.length} screenshots, dossier.json ${bytes} bytes`);
} catch (err) {
  if (err instanceof DossierError) fail(`buildDossier refused this entry: ${err.message}`);
  throw err;
}
