// The real backend code (apps-script/*.gs), on this machine and in memory, so the app can be tried without touching
// the spreadsheet. Data: the collection the importer left in .data/seed.json, laid out as the sheet holds it.
//
//   npm run import            builds .data/seed.json from the Notion export (once)
//   npm run backend:local     serves it on http://127.0.0.1:8787/exec
//   npm run dev:local         this and the app together
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadBackend } from '../tests/backend/harness.mjs';
import { seedToTabs } from './lib/tabs.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT ?? 8787);
const SEED = join(ROOT, '.data', 'seed.json');

export function createBackend(seed) {
  return loadBackend({ tabs: seedToTabs(seed), properties: { SPREADSHEET_ID: 'local' } });
}

function main() {
  if (!existsSync(SEED)) {
    console.error('There is no collection yet: run `npm run import` first.');
    process.exit(1);
  }
  const seed = JSON.parse(readFileSync(SEED, 'utf8'));
  const backend = createBackend(seed);
  createServer((request, response) => {
    const url = new URL(request.url, `http://localhost:${PORT}`);
    response.setHeader('Access-Control-Allow-Origin', '*');
    if (request.method === 'OPTIONS') { response.writeHead(204, { 'Access-Control-Allow-Headers': 'Content-Type' }).end(); return; }
    const started = Date.now();
    const answer = request.method === 'POST' ? backend.post('') : backend.get(url.searchParams.get('action') ?? undefined);
    console.log(`${request.method} ${answer.meta?.action || '?'} ok=${answer.ok} (${Date.now() - started} ms)`);
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(answer));
  // Only this machine can reach it: it serves the real collection. A phone gets to it through the dev server.
  }).listen(PORT, '127.0.0.1', () => console.log(`Local backend on http://127.0.0.1:${PORT}/exec with ${seed.games.length} games`));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
