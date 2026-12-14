// A stand-in for the backend, on this machine and in memory, so the app can be tried without a spreadsheet.
// It answers what the Apps Script of Sprint 1 will answer: `{ ok, data, errors, meta }`.
//
//   npm run import            builds .data/seed.json from the Notion export (once)
//   npm run backend:local     serves it on http://127.0.0.1:8787/exec
//   npm run dev               the app asks /exec on its own address, and Vite passes it on to this one
//
// The collection goes through the sheet's shape (scripts/lib/tabs.mjs) and back before it is served, so what the app
// gets is what a spreadsheet would give: empty cells, joined lists and all.
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedToTabs, tabsToCollection } from './lib/tabs.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT ?? 8787);
const SEED = join(ROOT, '.data', 'seed.json');

export function createBackend(seed) {
  const tabs = seedToTabs(seed);
  const answer = (action, ok, data, errors = []) => ({ ok, data, errors, meta: { action, timestamp: new Date().toISOString() } });
  return {
    tabs,
    get(action) {
      if (action === 'getBootstrap') {
        const { collection, issues } = tabsToCollection(tabs);
        return answer(action, true, collection, issues);
      }
      return answer(action, false, null, [{ severity: 'error', code: 'unsupported_action', message: `Acción no soportada: ${action || '(ninguna)'}.` }]);
    },
  };
}

function main() {
  if (!existsSync(SEED)) {
    console.error('There is no collection yet: run `npm run import` first.');
    process.exit(1);
  }
  const backend = createBackend(JSON.parse(readFileSync(SEED, 'utf8')));
  createServer((request, response) => {
    const url = new URL(request.url, `http://localhost:${PORT}`);
    response.setHeader('Access-Control-Allow-Origin', '*');
    if (request.method === 'OPTIONS') { response.writeHead(204, { 'Access-Control-Allow-Headers': 'Content-Type' }).end(); return; }
    const started = Date.now();
    const answer = backend.get(url.searchParams.get('action') ?? '');
    console.log(`${request.method} ${answer.meta.action || '?'} ok=${answer.ok} (${Date.now() - started} ms)`);
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(answer));
  // Only this machine can reach it: it serves the real collection. A phone gets to it through the dev server.
  }).listen(PORT, '127.0.0.1', () => console.log(`Local backend on http://127.0.0.1:${PORT}/exec with ${backend.tabs.Games.length - 1} games`));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
