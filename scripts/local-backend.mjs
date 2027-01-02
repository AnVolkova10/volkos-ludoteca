// The real backend code (apps-script/*.gs), on this machine and in memory, so the app can be tried, and edited,
// without touching the spreadsheet. What is saved here lives until this stops.
//
// Data: the last copy of the spreadsheet (`npm run sheets -- backup`, in .sheets-backups/). Without one, the
// collection the importer left in .data/seed.json.
//
//   npm run backend:local     serves it on http://127.0.0.1:8787/exec
//   npm run dev:local         this and the app together
//
// The key to edit here is «local».
//
// LOCAL_EMPTY_TOURNAMENT=1 starts it with nobody, no edition and no play, whatever the copy holds: to try the
// tournament from nothing.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadBackend } from '../tests/backend/harness.mjs';
import { TOURNAMENT_TABS, seedToTabs } from './lib/tabs.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT ?? 8787);
const SEED = join(ROOT, '.data', 'seed.json');
const BACKUPS = join(ROOT, '.sheets-backups');
export const LOCAL_KEY = 'local';

/** The backend over a collection as the importer writes it. */
export function createBackend(seed) {
  return backendOver(seedToTabs(seed));
}

/** The backend over the sheet's own tabs ({ TabName: rows }). */
export function backendOver(tabs) {
  return loadBackend({ tabs, properties: { SPREADSHEET_ID: 'local', WRITE_KEY: LOCAL_KEY } });
}

/**
 * The tournament's tabs as this code expects them: a copy made before a column was added gets that column, empty, at
 * the end of its header; and `empty` leaves only the headers.
 */
export function withTournament(tabs, empty = false) {
  const own = Object.fromEntries(Object.entries(TOURNAMENT_TABS).filter(([title]) => empty || tabs[title]).map(([title, columns]) => {
    if (empty) return [title, [[...columns]]];
    const header = tabs[title][0] ?? [];
    return [title, [[...header, ...columns.filter(column => !header.includes(column))], ...tabs[title].slice(1)]];
  }));
  return { ...tabs, ...own };
}

/** The newest copy of the spreadsheet in .sheets-backups/, or null. Their names start with the date, so they sort. */
export function latestBackup(dir = BACKUPS) {
  if (!existsSync(dir)) return null;
  const name = readdirSync(dir).filter(file => file.endsWith('-all.json')).sort().at(-1);
  return name ? { name, tabs: JSON.parse(readFileSync(join(dir, name), 'utf8')).tabs } : null;
}

function readBody(request) {
  return new Promise(done => {
    const chunks = [];
    request.on('data', chunk => chunks.push(chunk));
    request.on('end', () => done(Buffer.concat(chunks).toString('utf8')));
  });
}

function main() {
  const backup = latestBackup();
  if (!backup && !existsSync(SEED)) {
    console.error('There is no collection yet: run `npm run sheets -- backup`, or `npm run import`.');
    process.exit(1);
  }
  const backend = backup ? backendOver(withTournament(backup.tabs, process.env.LOCAL_EMPTY_TOURNAMENT === '1')) : createBackend(JSON.parse(readFileSync(SEED, 'utf8')));
  const source = backup ? `the sheet's copy ${backup.name}` : '.data/seed.json';
  createServer(async (request, response) => {
    const url = new URL(request.url, `http://localhost:${PORT}`);
    response.setHeader('Access-Control-Allow-Origin', '*');
    if (request.method === 'OPTIONS') { response.writeHead(204, { 'Access-Control-Allow-Headers': 'Content-Type' }).end(); return; }
    const started = Date.now();
    const answer = request.method === 'POST' ? backend.postRaw(await readBody(request)) : backend.get(url.searchParams.get('action') ?? undefined);
    // Apps Script takes seconds to answer. LOCAL_DELAY_MS makes this one as slow, to see how the app waits.
    const delay = Number(process.env.LOCAL_DELAY_MS ?? 0);
    if (delay > 0) await new Promise(done => setTimeout(done, delay));
    console.log(`${request.method} ${answer.meta?.action || '?'} ok=${answer.ok}${answer.ok ? '' : ` (${answer.errors.map(issue => issue.code).join(', ')})`} (${Date.now() - started} ms)`);
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(answer));
  // Only this machine can reach it: it serves the real collection. A phone gets to it through the dev server.
  }).listen(PORT, '127.0.0.1', () => console.log(`Local backend on http://127.0.0.1:${PORT}/exec with ${backend.get('getBootstrap').data.games.length} games, from ${source}. Key to edit: «${LOCAL_KEY}»`));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
