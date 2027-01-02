// Direct access to the spreadsheet through a Google service account, without Apps Script.
//
// Since 18/12/2026 the spreadsheet is where the collection lives: the app edits it, and Notion is no longer used.
//
//   npm run sheets -- check              reads the sheet with the backend's own code and says what it holds and
//                                        what it could not read (read only)
//   npm run sheets -- backup             every tab into .sheets-backups/ (read only)
//   npm run sheets -- add-game <file>    shows the game a JSON file describes as it would be added, and writes nothing
//   npm run sheets -- add-game <file> --yes   backs the sheet up and adds it: one row in Games, its related products
//                                        and the options it brings. See AGENTS.md for the file and the rules
//   npm run sheets -- add-layout-tab [--yes]  adds the empty tab where the 3D library's layout is kept
//   npm run sheets -- add-tournament-tabs [--yes]  adds the three empty tabs of the tournament: People, Events, Plays;
//                                                  and, once they are there, a column they gained since
//   npm run sheets -- add-fields <file>  shows the fields a JSON file describes as they would be added
//   npm run sheets -- add-fields <file> --yes   backs the sheet up and adds them: a row in Fields and a column at the
//                                        end of Games for each, with the values the file gives
//
// From the days when the sheet was a copy of the Notion export:
//
//   npm run sheets -- check --seed       also compares the sheet with .data/seed.json
//   npm run sheets -- load               shows what loading the importer's collection would write
//   npm run sheets -- load --yes         writes the four tabs. It refuses when one already has rows
//   npm run sheets -- load --yes --replace --discard-edits
//                                        writes over the sheet, and EVERYTHING edited from the app is lost (it stays
//                                        in the backup made first). Only to start over from the Notion export
//
// Config lives in .env.sheets (gitignored): SHEETS_SPREADSHEET_ID and SHEETS_KEY_FILE, the service account key,
// kept outside the repo. Only that file is read.
import { createSign } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual, parseEnv } from 'node:util';
import { loadBackend } from '../tests/backend/harness.mjs';
import { planNewFields } from './lib/new-fields.mjs';
import { planNewGame } from './lib/new-game.mjs';
import { FIELD_COLUMNS, GAME_COLUMNS, LAYOUT_COLUMNS, LAYOUT_TAB, OPTION_COLUMNS, RELATED_COLUMNS, TAB_NAMES, TOURNAMENT_NOT_TEXT, TOURNAMENT_TABS, collectionOf, seedToTabs } from './lib/tabs.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const GOOGLE_API = 'https://sheets.googleapis.com/v4/spreadsheets';
const READ_SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly';
const WRITE_SCOPE = 'https://www.googleapis.com/auth/spreadsheets';

const fail = message => { console.error(message); process.exit(1); };

// --- What does not need the network, so the tests can run it ---

/** The columns of each tab that hold text. They get the plain-text format, so Sheets never turns «8+», «-» or a name
 *  that is a number into something else when a cell is edited by hand. */
export function textColumns(tabs, fields) {
  const fixed = {
    Fields: FIELD_COLUMNS.filter(column => !['order', 'min', 'max', 'step', 'active'].includes(column)),
    Options: OPTION_COLUMNS.filter(column => !['order', 'none', 'active'].includes(column)),
    Games: GAME_COLUMNS.filter(column => !['id', 'active', 'relatedChecked'].includes(column)),
    Related: RELATED_COLUMNS.filter(column => !['id', 'gameId', 'year', 'order'].includes(column)),
  };
  const textFields = fields.filter(field => field.type !== 'number' && field.type !== 'check').map(field => field.id);
  const names = { ...fixed, Games: [...fixed.Games, ...textFields] };
  return Object.fromEntries(TAB_NAMES.map(tab => [tab, names[tab].map(column => tabs[tab][0].indexOf(column)).filter(index => index !== -1)]));
}

/** Where two collections differ, in words, a few at most. Empty when they are the same. */
export function differences(expected, found, limit = 12) {
  const out = [];
  const say = text => { if (out.length < limit) out.push(text); };
  for (const part of ['fields', 'options', 'related']) {
    if (expected[part].length !== found[part].length) say(`${part}: ${found[part].length} rows, expected ${expected[part].length}.`);
    else expected[part].forEach((row, index) => { if (!isDeepStrictEqual(row, found[part][index])) say(`${part}, row ${index + 1} (${row.id ?? row.label ?? row.name}) differs.`); });
  }
  if (!isDeepStrictEqual(expected.layout ?? null, found.layout ?? null)) say('The layout of the 3D library differs.');
  const byId = new Map(found.games.map(game => [game.id, game]));
  if (expected.games.length !== found.games.length) say(`games: ${found.games.length}, expected ${expected.games.length}.`);
  for (const game of expected.games) {
    const other = byId.get(game.id);
    if (!other) { say(`Game ${game.id} (${game.name}) is missing.`); continue; }
    for (const key of ['name', 'emoji', 'addedAt', 'updatedAt', 'active', 'relatedChecked']) {
      if (game[key] !== other[key]) say(`Game ${game.id} (${game.name}), ${key}: ${JSON.stringify(other[key])}, expected ${JSON.stringify(game[key])}.`);
    }
    for (const field of Object.keys(game.values)) {
      if (!isDeepStrictEqual(game.values[field], other.values[field])) say(`Game ${game.id} (${game.name}), ${field}: ${JSON.stringify(other.values[field])}, expected ${JSON.stringify(game.values[field])}.`);
    }
  }
  return out;
}

/** The sheet's tabs, read by the backend's own code. */
export function readWithBackend(tabs) {
  return loadBackend({ tabs }).get('getBootstrap');
}

// --- Google ---

function config() {
  const file = join(ROOT, '.env.sheets');
  if (!existsSync(file)) fail('Missing .env.sheets (SHEETS_SPREADSHEET_ID and SHEETS_KEY_FILE).');
  const env = parseEnv(readFileSync(file, 'utf8'));
  if (!env.SHEETS_SPREADSHEET_ID || !env.SHEETS_KEY_FILE) fail('.env.sheets needs SHEETS_SPREADSHEET_ID and SHEETS_KEY_FILE.');
  return { id: env.SHEETS_SPREADSHEET_ID, key: JSON.parse(readFileSync(env.SHEETS_KEY_FILE, 'utf8')) };
}

async function accessToken(key, scope) {
  const part = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({ iss: key.client_email, scope, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 600 })}`;
  const assertion = `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url')}`;
  const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }) });
  const body = await response.json();
  if (!body.access_token) fail(`Google refused the service account: ${body.error ?? response.status}.`);
  return body.access_token;
}

function client(id, token) {
  const call = async (path, options = {}) => {
    const response = await fetch(`${GOOGLE_API}/${id}${path}`, { ...options, headers: { Authorization: `Bearer ${token}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}) } });
    const body = await response.json();
    if (!response.ok) fail(`Google answered ${response.status} ${body.error?.status ?? ''}: ${body.error?.message ?? ''}`);
    return body;
  };
  return {
    sheets: async () => (await call('?fields=properties.title,sheets.properties(sheetId,title,gridProperties)')).sheets.map(sheet => sheet.properties),
    values: async titles => {
      if (titles.length === 0) return {};
      const ranges = titles.map(title => `ranges=${encodeURIComponent(`'${title.replaceAll("'", "''")}'`)}`).join('&');
      const body = await call(`/values:batchGet?${ranges}&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING`);
      return Object.fromEntries(titles.map((title, index) => [title, body.valueRanges[index].values ?? []]));
    },
    batchUpdate: requests => call(':batchUpdate', { method: 'POST', body: JSON.stringify({ requests }) }),
    clear: titles => call('/values:batchClear', { method: 'POST', body: JSON.stringify({ ranges: titles.map(title => `'${title}'`) }) }),
    // RAW: every value is stored as it is given. With USER_ENTERED Sheets would turn «2024-12-19» into a date cell.
    write: tabs => call('/values:batchUpdate', { method: 'POST', body: JSON.stringify({ valueInputOption: 'RAW', data: Object.entries(tabs).map(([title, values]) => ({ range: `'${title}'!A1`, values })) }) }),
    /** Removes whole rows of a tab: `from` counts from 1. */
    deleteRows: (sheetId, from, count = 1) => call(':batchUpdate', { method: 'POST', body: JSON.stringify({ requests: [{ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: from - 1, endIndex: from - 1 + count } } }] }) }),
    /** Cells written from a given row and column of a tab on (both count from 1; the column defaults to the first). RAW, like everything else. */
    writeAt: blocks => call('/values:batchUpdate', { method: 'POST', body: JSON.stringify({ valueInputOption: 'RAW', data: blocks.map(({ title, row, column = 1, values }) => ({ range: `'${title}'!${columnLetters(column)}${row}`, values })) }) }),
  };
}

/** A column's letters, counting from 1: 1 is A, 27 is AA. */
export function columnLetters(column) {
  let letters = '';
  for (let rest = column; rest > 0; rest = Math.floor((rest - 1) / 26)) letters = String.fromCharCode(65 + ((rest - 1) % 26)) + letters;
  return letters;
}

/** The spreadsheet, ready to read or to write, with its tabs as they are now. For the other scripts. */
export async function openSheet({ write = false } = {}) {
  const { id, key } = config();
  const api = client(id, await accessToken(key, write ? WRITE_SCOPE : READ_SCOPE));
  return { api, ...(await readSheet(api)) };
}

/**
 * What it takes to add, to the tournament's tabs that are already there, the columns they gained since: each one at
 * the end of its header, as plain text when it holds text. `sheets` says how wide each tab's grid is.
 */
export function planTournamentColumns(tabs, sheets) {
  const missing = Object.keys(TOURNAMENT_TABS).filter(title => tabs[title]).flatMap(title => {
    const header = (tabs[title][0] ?? []).map(String);
    return TOURNAMENT_TABS[title].filter(column => !header.includes(column)).map((column, index) => ({ title, column, at: header.length + index + 1 }));
  });
  const sheetOf = title => sheets.find(sheet => sheet.title === title);
  return {
    missing,
    grow: [...new Set(missing.map(one => one.title))].flatMap(title => {
      const sheet = sheetOf(title);
      const needs = Math.max(...missing.filter(one => one.title === title).map(one => one.at));
      return sheet && sheet.gridProperties.columnCount < needs ? [{ appendDimension: { sheetId: sheet.sheetId, dimension: 'COLUMNS', length: needs - sheet.gridProperties.columnCount } }] : [];
    }),
    asText: missing.filter(one => !TOURNAMENT_NOT_TEXT.includes(one.column)).map(one => ({
      repeatCell: { range: { sheetId: sheetOf(one.title)?.sheetId, startColumnIndex: one.at - 1, endColumnIndex: one.at }, cell: { userEnteredFormat: { numberFormat: { type: 'TEXT' } } }, fields: 'userEnteredFormat.numberFormat' },
    })),
    headers: missing.map(one => ({ title: one.title, row: 1, column: one.at, values: [[one.column]] })),
  };
}

/** Only the tabs the backend knows, for its code: the collection's, the layout and the tournament's. The sheet may hold others of Ángela's. */
export const collectionTabs = tabs => Object.fromEntries([...TAB_NAMES, LAYOUT_TAB, ...Object.keys(TOURNAMENT_TABS)].filter(title => tabs[title]).map(title => [title, tabs[title]]));

/** The tournament in the sheet's tabs, read by the backend's own code. */
export function readTournamentWithBackend(tabs) {
  return loadBackend({ tabs }).get('getTournament');
}

/** What it takes to add the tournament's tabs that are not there yet: the requests that make them, and their headers. */
export function planTournamentTabs(existing) {
  const missing = Object.keys(TOURNAMENT_TABS).filter(title => !existing.includes(title));
  return {
    missing,
    create: missing.map(title => ({ addSheet: { properties: { title, gridProperties: { rowCount: 1000, columnCount: TOURNAMENT_TABS[title].length + 2, frozenRowCount: 1 } } } })),
    headers: missing.map(title => ({ title, row: 1, values: [TOURNAMENT_TABS[title]] })),
    /** Once the tabs exist and their ids are known: every column that holds text becomes plain text, so a day stays a text. */
    asText: sheetIds => missing.flatMap(title => TOURNAMENT_TABS[title].flatMap((column, index) => (TOURNAMENT_NOT_TEXT.includes(column) ? [] : [{
      repeatCell: { range: { sheetId: sheetIds[title], startColumnIndex: index, endColumnIndex: index + 1 }, cell: { userEnteredFormat: { numberFormat: { type: 'TEXT' } } }, fields: 'userEnteredFormat.numberFormat' },
    }]))),
  };
}

const readSeed = () => {
  const file = join(ROOT, '.data', 'seed.json');
  if (!existsSync(file)) fail('There is no collection yet: run `npm run import` first.');
  return collectionOf(JSON.parse(readFileSync(file, 'utf8')));
};

async function readSheet(api) {
  const sheets = await api.sheets();
  const tabs = await api.values(sheets.map(sheet => sheet.title));
  return { sheets, tabs };
}

export function backupFile(tabs) {
  const dir = join(ROOT, '.sheets-backups');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${new Date().toISOString().replaceAll(':', '-').slice(0, 19)}-all.json`);
  writeFileSync(file, JSON.stringify({ tabs }));
  return file;
}

function report(seed, tabs) {
  const answer = readWithBackend(tabs);
  if (!answer.ok) {
    console.log('The backend cannot read the sheet:');
    for (const issue of answer.errors) console.log(`  - ${issue.code}: ${issue.message}`);
    return false;
  }
  for (const issue of answer.errors) console.log(`  warning, ${issue.code}: ${issue.message}`);
  if (!seed) {
    const archived = answer.data.games.filter(game => !game.active).length;
    console.log(`The backend reads the sheet: ${answer.data.games.length} games${archived ? ` (${archived} archived)` : ''}, ${answer.data.related.length} related products, ${answer.data.fields.length} fields and ${answer.data.options.length} options${answer.errors.length ? `, with ${answer.errors.length} warnings` : ', with nothing it could not read'}.`);
    // The tournament is read apart: its tabs may not be there yet, and a row of it that cannot be read is a warning.
    const tournament = readTournamentWithBackend(tabs);
    for (const issue of tournament.errors) console.log(`  warning, ${issue.code}: ${issue.message}`);
    const { ready, people, events, plays } = tournament.data;
    console.log(ready ? `The tournament: ${people.length} people, ${events.length} editions and ${plays.length} plays${tournament.errors.length ? `, with ${tournament.errors.length} warnings` : ''}.` : 'The tournament has no tabs yet (npm run sheets -- add-tournament-tabs).');
    return answer.errors.length === 0 && tournament.errors.length === 0;
  }
  const found = differences(seed, answer.data);
  if (found.length === 0) {
    console.log(`The sheet holds the collection: ${answer.data.games.length} games, ${answer.data.related.length} related products, ${answer.data.fields.length} fields and ${answer.data.options.length} options, the same as .data/seed.json.`);
    return true;
  }
  console.log('The sheet differs from .data/seed.json:');
  for (const line of found) console.log(`  - ${line}`);
  return false;
}

async function main() {
  const [command, ...flags] = process.argv.slice(2);
  if (!['check', 'backup', 'load', 'add-game', 'add-fields', 'add-layout-tab', 'add-tournament-tabs'].includes(command)) fail('Usage: npm run sheets -- check [--seed] | backup | add-game <file.json> [--yes] | add-fields <file.json> [--yes] | add-layout-tab [--yes] | add-tournament-tabs [--yes] | load [--yes] [--replace --discard-edits]');
  const { id, key } = config();
  const writing = ['load', 'add-game', 'add-fields', 'add-layout-tab', 'add-tournament-tabs'].includes(command) && flags.includes('--yes');
  const api = client(id, await accessToken(key, writing ? WRITE_SCOPE : READ_SCOPE));
  const { sheets, tabs } = await readSheet(api);

  if (command === 'backup') {
    console.log(`Backup: ${backupFile(tabs)} (${Object.entries(tabs).map(([title, rows]) => `${title} ${rows.length}`).join(', ')})`);
    return;
  }
  if (command === 'check') {
    process.exitCode = report(flags.includes('--seed') ? readSeed() : null, tabs) ? 0 : 1;
    return;
  }

  if (command === 'add-game') {
    const file = flags.find(flag => !flag.startsWith('--'));
    if (!file || !existsSync(file)) fail('Say which file describes the game: npm run sheets -- add-game <file.json> [--yes]');
    const plan = planNewGame(collectionTabs(tabs), JSON.parse(readFileSync(file, 'utf8')));
    for (const line of plan.summary) console.log(line);
    if (plan.problems.length > 0) {
      console.log('It cannot be added:');
      for (const problem of plan.problems) console.log(`  - ${problem}`);
      process.exitCode = 1;
      return;
    }
    if (!writing) { console.log('Nothing was written. Add --yes to add it.'); return; }
    console.log(`Backup first: ${backupFile(tabs)}`);
    await api.writeAt(plan.blocks);
    const after = (await readSheet(api)).tabs;
    const problems = plan.verify(collectionTabs(after));
    if (problems.length > 0) {
      console.log('Written, but it does not read back as given:');
      for (const problem of problems) console.log(`  - ${problem}`);
      process.exitCode = 1;
      return;
    }
    console.log(`Added, and it reads back the same: game ${plan.id}, «${plan.name}».`);
    return;
  }

  if (command === 'add-layout-tab') {
    if (sheets.some(sheet => sheet.title === LAYOUT_TAB)) { console.log(`The tab ${LAYOUT_TAB} is already there: nothing to do.`); return; }
    console.log(`It would add the tab ${LAYOUT_TAB}, empty, with the header: ${LAYOUT_COLUMNS.join(', ')}.`);
    if (!writing) { console.log('Nothing was written. Add --yes to add it.'); return; }
    const before = readWithBackend(collectionTabs(tabs)).data;
    await api.batchUpdate([{ addSheet: { properties: { title: LAYOUT_TAB, gridProperties: { rowCount: 400, columnCount: LAYOUT_COLUMNS.length + 2, frozenRowCount: 1 } } } }]);
    await api.writeAt([{ title: LAYOUT_TAB, row: 1, values: [LAYOUT_COLUMNS] }]);
    const after = readWithBackend(collectionTabs((await readSheet(api)).tabs)).data;
    console.log(isDeepStrictEqual(after, before) ? 'Added. The collection reads the same as before: there is no layout yet.' : 'Added, but THE COLLECTION READS DIFFERENTLY.');
    process.exitCode = isDeepStrictEqual(after, before) ? 0 : 1;
    return;
  }

  if (command === 'add-tournament-tabs') {
    const plan = planTournamentTabs(sheets.map(sheet => sheet.title));
    if (plan.missing.length === 0) {
      // The tabs are there. A column the tournament gained since is added at the end of its header: nothing else moves.
      const columns = planTournamentColumns(tabs, sheets);
      if (columns.missing.length === 0) { console.log(`The tabs ${Object.keys(TOURNAMENT_TABS).join(', ')} are already there, with every column: nothing to do.`); return; }
      for (const { title, column, at } of columns.missing) console.log(`It would add the column ${column} to the tab ${title}, as its column ${columnLetters(at)}, empty.`);
      if (!writing) { console.log('Nothing was written. Add --yes to add them.'); return; }
      console.log(`Backup first: ${backupFile(tabs)}`);
      const before = { collection: readWithBackend(collectionTabs(tabs)).data, tournament: readTournamentWithBackend(collectionTabs(tabs)).data };
      if (columns.grow.length > 0) await api.batchUpdate(columns.grow);
      if (columns.asText.length > 0) await api.batchUpdate(columns.asText);
      await api.writeAt(columns.headers);
      const after = collectionTabs((await readSheet(api)).tabs);
      const same = isDeepStrictEqual(readWithBackend(after).data, before.collection);
      // Every row that was there reads as it did, with the new column empty; a row someone added meanwhile is theirs.
      const now = readTournamentWithBackend(after);
      const kept = ['people', 'events', 'plays'].every(list => before.tournament[list].every(row => now.data[list].some(other => isDeepStrictEqual(other, row))));
      const there = planTournamentColumns(after, sheets).missing.length === 0;
      console.log(same && kept && there && now.errors.length === 0 ? 'Added. The collection and the tournament read the same as before.' : `Added, but ${!there ? 'A COLUMN IS STILL MISSING' : !same ? 'THE COLLECTION READS DIFFERENTLY' : 'THE TOURNAMENT READS DIFFERENTLY'}.`);
      process.exitCode = same && kept && there && now.errors.length === 0 ? 0 : 1;
      return;
    }
    for (const title of plan.missing) console.log(`It would add the tab ${title}, empty, with the header: ${TOURNAMENT_TABS[title].join(', ')}.`);
    if (!writing) { console.log('Nothing was written. Add --yes to add them.'); return; }
    console.log(`Backup first: ${backupFile(tabs)}`);
    const before = readWithBackend(collectionTabs(tabs)).data;
    await api.batchUpdate(plan.create);
    const sheetIds = Object.fromEntries((await api.sheets()).map(sheet => [sheet.title, sheet.sheetId]));
    await api.batchUpdate(plan.asText(sheetIds));
    await api.writeAt(plan.headers);
    const after = collectionTabs((await readSheet(api)).tabs);
    const same = isDeepStrictEqual(readWithBackend(after).data, before);
    const tournament = readTournamentWithBackend(after);
    const empty = tournament.ok && tournament.data.ready && tournament.errors.length === 0 && tournament.data.people.length + tournament.data.events.length + tournament.data.plays.length === 0;
    console.log(same && empty ? 'Added. The collection reads the same as before, and the tournament reads empty and ready.' : `Added, but ${same ? 'THE TOURNAMENT DOES NOT READ EMPTY AND READY' : 'THE COLLECTION READS DIFFERENTLY'}.`);
    process.exitCode = same && empty ? 0 : 1;
    return;
  }

  if (command === 'add-fields') {
    const file = flags.find(flag => !flag.startsWith('--'));
    if (!file || !existsSync(file)) fail('Say which file describes the fields: npm run sheets -- add-fields <file.json> [--yes]');
    const plan = planNewFields(collectionTabs(tabs), JSON.parse(readFileSync(file, 'utf8')));
    for (const line of plan.summary) console.log(line);
    if (plan.problems.length > 0) {
      console.log('They cannot be added:');
      for (const problem of plan.problems.slice(0, 20)) console.log(`  - ${problem}`);
      process.exitCode = 1;
      return;
    }
    if (plan.blocks.length === 0) { console.log('The file brings no field.'); return; }
    if (!writing) { console.log('Nothing was written. Add --yes to add them.'); return; }
    console.log(`Backup first: ${backupFile(tabs)}`);
    // Room for the new rows and columns, and the plain-text format where text goes.
    const grow = sheets.filter(sheet => plan.blocks.some(block => block.title === sheet.title)).map(sheet => {
      const needs = plan.blocks.filter(block => block.title === sheet.title).reduce((most, block) => ({ rows: Math.max(most.rows, block.row - 1 + block.values.length), columns: Math.max(most.columns, block.column - 1 + block.values[0].length) }), { rows: 0, columns: 0 });
      return { updateSheetProperties: { properties: { sheetId: sheet.sheetId, gridProperties: { rowCount: Math.max(sheet.gridProperties.rowCount, needs.rows), columnCount: Math.max(sheet.gridProperties.columnCount, needs.columns) } }, fields: 'gridProperties(rowCount,columnCount)' } };
    });
    const sheetIds = Object.fromEntries(sheets.map(sheet => [sheet.title, sheet.sheetId]));
    const asText = plan.textColumns.map(({ title, column }) => ({ repeatCell: { range: { sheetId: sheetIds[title], startColumnIndex: column - 1, endColumnIndex: column }, cell: { userEnteredFormat: { numberFormat: { type: 'TEXT' } } }, fields: 'userEnteredFormat.numberFormat' } }));
    await api.batchUpdate([...grow, ...asText]);
    await api.writeAt(plan.blocks);
    const problems = plan.verify(collectionTabs((await readSheet(api)).tabs));
    if (problems.length > 0) {
      console.log('Written, but it does not read back as given:');
      for (const problem of problems) console.log(`  - ${problem}`);
      process.exitCode = 1;
      return;
    }
    console.log('Added, and everything reads back the same: the new fields as given, the rest as it was.');
    return;
  }

  const seed = readSeed();

  // load
  const target = seedToTabs(seed);
  const rowsNow = Object.fromEntries(TAB_NAMES.map(title => [title, Math.max(0, (tabs[title] ?? []).length - 1)]));
  const existing = new Set(sheets.map(sheet => sheet.title));
  console.log('Loading would write:');
  for (const title of TAB_NAMES) {
    console.log(`  ${title}: ${target[title].length - 1} rows, ${target[title][0].length} columns (${existing.has(title) ? `the tab has ${rowsNow[title]} rows now` : 'the tab does not exist yet'})`);
  }
  if (!writing) { console.log('Nothing was written. Add --yes to load.'); return; }

  const occupied = TAB_NAMES.filter(title => rowsNow[title] > 0);
  // The sheet is where the collection lives now. Loading over it throws away everything edited from the app.
  if (occupied.length > 0 && !(flags.includes('--replace') && flags.includes('--discard-edits'))) {
    fail(`These tabs already have rows: ${occupied.join(', ')}. Since 18/12/2026 the sheet is the collection itself, edited from the app: loading the Notion export over it loses every edit. To add a game use add-game. To start over anyway: --replace --discard-edits (a backup is made first).`);
  }
  if (occupied.length > 0) console.log(`Backup first: ${backupFile(tabs)}`);

  // Tabs big enough for what goes in them: a new tab has 26 columns, and Games needs more.
  const sizes = Object.fromEntries(TAB_NAMES.map(title => [title, { rowCount: target[title].length + 200, columnCount: target[title][0].length + 5 }]));
  const create = TAB_NAMES.filter(title => !existing.has(title)).map(title => ({ addSheet: { properties: { title, gridProperties: { ...sizes[title], frozenRowCount: 1 } } } }));
  const grow = sheets.filter(sheet => TAB_NAMES.includes(sheet.title)).map(sheet => ({
    updateSheetProperties: {
      properties: { sheetId: sheet.sheetId, gridProperties: { rowCount: Math.max(sheet.gridProperties.rowCount, sizes[sheet.title].rowCount), columnCount: Math.max(sheet.gridProperties.columnCount, sizes[sheet.title].columnCount), frozenRowCount: 1 } },
      fields: 'gridProperties(rowCount,columnCount,frozenRowCount)',
    },
  }));
  if (create.length + grow.length > 0) await api.batchUpdate([...create, ...grow]);

  const sheetIds = Object.fromEntries((await api.sheets()).map(sheet => [sheet.title, sheet.sheetId]));
  const text = textColumns(target, seed.fields);
  await api.batchUpdate(TAB_NAMES.flatMap(title => text[title].map(index => ({
    repeatCell: { range: { sheetId: sheetIds[title], startColumnIndex: index, endColumnIndex: index + 1 }, cell: { userEnteredFormat: { numberFormat: { type: 'TEXT' } } }, fields: 'userEnteredFormat.numberFormat' },
  }))));
  if (occupied.length > 0) await api.clear(TAB_NAMES);
  await api.write(target);

  console.log('Written. Reading it back:');
  process.exitCode = report(seed, (await readSheet(api)).tabs) ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
