// DEALFALL's hand-in program: Node 22+, standard library only, nothing to install.
//
// The site is this repository's app/ folder: plain files a browser opens at app/index.html, ES modules and one
// stylesheet, no build step, no framework, and nothing loaded over the network. The deals sit in app/deals.js.
//
// Running it copies app/ and screenshots/ beside this file into the output folder and writes dossier.json there,
// using the vendored make.fun library. That dossier is what the judge reads: the screenshots, the files a first
// load fetches with their raw and gzipped bytes, and an outline of the source. vendor/makefun-frontend.ts must
// stay byte for byte as the kit shipped it, because the scorer compares the dossier against its own copy.
//
// Serve the site locally first if you want to look at it:
//
//   node serve.ts            # http://localhost:8080, --port for another port
//
// Then build the hand-in. Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps. Only text_max_bytes shapes the dossier's text; the rest make the build fail loudly here
// instead of at the gate: four screenshots at most and 256 KiB each, 993 entries and 16 MiB under app/.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KiB`;

if (!existsSync(join(here, 'app', 'index.html'))) {
  throw new Error(`main.ts: no app/index.html beside ${here}, so there is no site to hand in`);
}

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'app'), join(outDir, 'app'), { recursive: true });

const shots = join(here, 'screenshots');
const outShots = join(outDir, 'screenshots');
mkdirSync(outShots, { recursive: true });
if (existsSync(shots)) cpSync(shots, outShots, { recursive: true });

const dossier = buildDossier(outDir, CAPS);
const dossierPath = join(outDir, 'dossier.json');
writeFileSync(dossierPath, dossier);

const shotCount = existsSync(shots)
  ? readdirSync(shots).filter((name) => /\.(png|jpe?g)$/i.test(name) && !name.startsWith('.')).length
  : 0;

console.log(`DEALFALL handed in at ${outDir}`);
console.log(`  app/         ${existsSync(join(outDir, 'app')) ? 'copied' : 'missing'}`);
console.log(`  screenshots/ ${shotCount} image${shotCount === 1 ? '' : 's'} (the gate wants 3 or 4)`);
console.log(`  dossier.json ${kb(statSync(dossierPath).size)}, text up to ${kb(CAPS.text_max_bytes)}`);

if (shotCount < 3 || shotCount > 4) {
  console.warn(`main.ts: ${shotCount} screenshots in screenshots/; the gate takes 3 or 4.`);
}
