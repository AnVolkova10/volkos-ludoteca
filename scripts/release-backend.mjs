// Publishes the backend (apps-script/) with clasp, one step at a time. It never prints ids, addresses or the key.
//
//   npm run backend:release -- push               uploads the .gs files; the live web app does not change yet
//   npm run backend:release -- version "what"     makes an immutable version of what was pushed and says its number
//   npm run backend:release -- test-deploy <n>    puts version n on a temporary web app and runs `checks test` on it
//   npm run backend:release -- checks [test|live] reads, refusals and, with the key, a save on a throwaway row; and
//                                                 the tournament, on people, an edition and a play made up for it
//                                   … --layout    also saves a layout and puts the tab back as it was. ONLY when nobody
//                                                 is moving boxes in the 3D library: the tab is the real one, and a layout
//                                                 saved meanwhile is overwritten when the tab is put back
//   npm run backend:release -- promote <n> "what" moves the live web app to version n. Its address does not change
//   npm run backend:release -- undeploy-test      removes the temporary web app
//   npm run backend:release -- check              asks the live web app for the collection, compares it with the
//                                                 sheet read directly, and says how long it took
//   npm run backend:release -- deploy <n> "what"  FIRST TIME ONLY: creates the web app and writes its address to .env
//
// A release: npm test · npm run sheets -- backup · push · version · test-deploy <n> · promote <n> · check ·
// undeploy-test. Going back: promote <the earlier version>. Never `deploy` again: the app's address would change.
//
// The script id is in apps-script/.clasp.json, the Google login in ~/.clasprc.json, the temporary web app's id in
// apps-script/.test-deployment and the key for the checks in .env.release (BACKEND_WRITE_KEY): all outside git.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual, parseEnv } from 'node:util';
import { CHECK_ID } from './lib/new-game.mjs';
import { LAYOUT_TAB } from './lib/tabs.mjs';
import { checkTournament } from './lib/tournament-checks.mjs';
import { backupFile, collectionTabs, differences, openSheet, readWithBackend } from './sheets.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// With a lower-case drive letter clasp takes the folder for a symlink and refuses to push.
const PROJECT = join(ROOT, 'apps-script').replace(/^[a-z]:/, drive => drive.toUpperCase());
const ENV_FILE = join(ROOT, '.env');
const RELEASE_ENV = join(ROOT, '.env.release');
const TEST_FILE = join(ROOT, 'apps-script', '.test-deployment');
const CLASP = '@google/clasp@3.4.1';
const URL_NAME = 'VITE_APPS_SCRIPT_URL';
const KEY_NAME = 'BACKEND_WRITE_KEY';
// CHECK_ID is the row the save check works on. It is added before and removed after: no real game is touched.

const WITH_LAYOUT = process.argv.includes('--layout');
const fail = message => { console.error(message); process.exit(1); };
// After a request: ending the process at once trips Node on Windows, so the code is set and the function returns.
const miss = message => { console.error(message); process.exitCode = 1; };
const maskIds = text => text.replace(/AKfy[A-Za-z0-9_-]+/g, 'AKfy…').replace(/\b1[A-Za-z0-9_-]{40,}\b/g, '1…');

function clasp(...args) {
  // npx runs through node itself, without a shell, so descriptions keep their accents and quotes on Windows too.
  const npx = process.platform === 'win32'
    ? [process.execPath, join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npx-cli.js')]
    : ['npx'];
  try {
    return execFileSync(npx[0], [...npx.slice(1), '-y', CLASP, ...args], { cwd: PROJECT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    fail(`clasp ${args[0]} failed: ${maskIds(`${error.stdout ?? ''}${error.stderr ?? ''}`.trim() || error.message)}`);
  }
}

const claspJson = output => JSON.parse(output.slice(output.search(/[[{]/)));
const liveUrl = () => (existsSync(ENV_FILE) ? parseEnv(readFileSync(ENV_FILE, 'utf8'))[URL_NAME] ?? '' : '');
const deploymentIdOf = url => /\/s\/([A-Za-z0-9_-]+)\/exec/.exec(url)?.[1] ?? '';
const urlOf = id => `https://script.google.com/macros/s/${id}/exec`;
const testId = () => (existsSync(TEST_FILE) ? readFileSync(TEST_FILE, 'utf8').trim() : '');
const writeKey = () => (existsSync(RELEASE_ENV) ? (parseEnv(readFileSync(RELEASE_ENV, 'utf8'))[KEY_NAME] ?? '').trim() : '');
const versionArg = value => (/^\d+$/.test(value ?? '') ? value : fail('Say which version: a number.'));
const textArg = value => (value && value.trim() ? value.trim() : fail('Say in a few words what this version changes.'));

function targetUrl(target = 'live') {
  if (target === 'test') return testId() ? urlOf(testId()) : fail('There is no temporary web app: run test-deploy <n> first.');
  if (target !== 'live') fail('The target is test or live.');
  return liveUrl() || fail(`There is no web app yet: .env has no ${URL_NAME}.`);
}

// What the web app answers, as JSON, or { page } when Google answers a page of its own instead.
async function ask(url, body) {
  const started = Date.now();
  const response = body === undefined
    ? await fetch(url, { redirect: 'follow' })
    : await fetch(url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  const text = await response.text();
  const took = Date.now() - started;
  try { return { answer: JSON.parse(text), took, size: text.length }; } catch { return { page: response.status, took }; }
}

const codesOf = result => (result.answer?.errors ?? []).map(issue => issue.code).join(', ') || (result.page ? `HTTP ${result.page}, not JSON` : 'none');

async function check() {
  const url = targetUrl('live');
  const { tabs } = await openSheet();
  const direct = readWithBackend(collectionTabs(tabs));
  if (!direct.ok) return miss(`The sheet itself cannot be read: ${direct.errors.map(issue => issue.code).join(', ')}.`);
  const result = await ask(`${url}?action=getBootstrap`);
  if (result.page) return miss(`The web app did not answer JSON (HTTP ${result.page}, ${result.took} ms): Google is not letting the request in. See «Si el web app no contesta» in apps-script/README.md.`);
  if (!result.answer.ok) return miss(`The web app answered, and refused (${result.took} ms): ${codesOf(result)}`);
  const found = differences(direct.data, result.answer.data);
  if (found.length > 0) return miss(`The web app answered in ${result.took} ms, but its collection differs from the sheet read directly:\n${found.map(line => `  - ${line}`).join('\n')}`);
  console.log(`The live web app answers the collection, the same as the sheet: ${result.answer.data.games.length} games in ${result.took} ms (${Math.round(result.size / 1024)} KB).`);
}

// Reads, refusals and, with the key, a real save. Every line says what was asked and what came back.
async function checks(target) {
  const url = targetUrl(target);
  const key = writeKey();
  let failed = 0;
  const expect = (what, ok, detail) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` — ${detail}` : ''}`); if (!ok) failed += 1; };

  console.log(`Checks on the ${target} web app:`);
  const read = await ask(`${url}?action=getBootstrap`);
  if (read.page) return miss(`  The web app did not answer JSON (HTTP ${read.page}). See «Si el web app no contesta» in apps-script/README.md.`);
  expect('reading needs no key', read.answer.ok === true, `${read.answer.data?.games?.length ?? 0} games in ${read.took} ms`);
  expect('a save sent as a GET is refused', (await ask(`${url}?action=updateGame&id=1`)).answer?.ok === false);

  const change = { id: CHECK_ID, changes: { score: 1 } };
  for (const [what, body] of [['a save without a key is refused', { action: 'updateGame', payload: change }], ['a save with a wrong key is refused', { action: 'updateGame', payload: change, key: 'not-the-key' }], ['checkKey with a wrong key is refused', { action: 'checkKey', key: 'not-the-key' }]]) {
    const result = await ask(url, body);
    expect(what, result.answer?.ok === false && ['unauthorized', 'writes_closed'].includes(result.answer.errors?.[0]?.code), codesOf(result));
  }
  expect('an action nobody knows is refused', (await ask(url, { action: 'deleteEverything', key })).answer?.errors?.[0]?.code === 'unsupported_action');

  if (!key) {
    console.log(`  ---- no ${KEY_NAME} in .env.release: the checks that save were NOT run.`);
    return failed > 0 ? miss(`${failed} check(s) failed.`) : console.log('The checks that need no key passed. The save was not tried.');
  }

  const accepted = await ask(url, { action: 'checkKey', key });
  expect('checkKey with the key', accepted.answer?.ok === true, codesOf(accepted));
  if (accepted.answer?.ok !== true) return miss('The key in .env.release is not the one in the script (WRITE_KEY): the save was not tried.');

  // A throwaway game, added straight to the sheet. Everything that follows is saved on it and on nothing else.
  const sheet = await openSheet({ write: true });
  console.log(`  Backup first: ${backupFile(sheet.tabs)}`);
  const before = readWithBackend(collectionTabs(sheet.tabs)).data;
  if (before.games.some(game => game.id === CHECK_ID)) return miss(`  A row with id ${CHECK_ID} is already in Games, from a check that did not finish. Remove it by hand and run this again.`);
  const header = sheet.tabs.Games[0].map(String);
  const rowNumber = sheet.tabs.Games.length + 1;
  const blank = { id: CHECK_ID, name: 'zz backend check', emoji: '🧪', addedAt: '2026-01-01', updatedAt: '2026-01-01T00:00:00.000Z', active: false, relatedChecked: false };
  await sheet.api.writeAt([{ title: 'Games', row: rowNumber, values: [header.map(column => blank[column] ?? '')] }]);

  try {
    const optionsOf = set => before.options.filter(option => option.set === set).map(option => option.label);
    const field = id => before.fields.find(candidate => candidate.id === id);
    // Values Sheets likes to turn into something else: «8+», a fraction that looks like a date, a number as text.
    const wanted = {
      designer: '12/3',
      heldBy: '0042',
      age: optionsOf(field('age').optionSet).find(label => /\+/.test(label)) ?? optionsOf(field('age').optionSet)[0],
      gameType: optionsOf(field('gameType').optionSet).slice(0, 2),
      score: 7,
      complexity: 2.5,
      light: true,
      manual: 'https://example.com/rules.pdf?a=1&b=2',
      name: 'zz backend check — saved',
    };
    const saved = await ask(url, { action: 'updateGame', payload: { id: CHECK_ID, changes: wanted }, key });
    expect('a save with the key', saved.answer?.ok === true, `${codesOf(saved)}, ${saved.took} ms`);
    const answered = saved.answer?.data?.game;
    const { name: wantedName, ...wantedValues } = wanted;
    expect('the save answers the game as it reads now', Boolean(answered) && answered.name === wantedName && Object.entries(wantedValues).every(([id, value]) => isDeepStrictEqual(answered.values[id], value)));
    expect('the save stamps updatedAt', Boolean(answered) && answered.updatedAt !== blank.updatedAt && !Number.isNaN(Date.parse(answered.updatedAt)));

    // The sheet itself, read without the backend: the cells hold what was sent, as text, number or true/false.
    const cells = (await openSheet()).tabs.Games[rowNumber - 1] ?? [];
    const raw = Object.fromEntries(header.map((column, index) => [column, cells[index] ?? '']));
    expect('text stays text in the sheet («12/3», «0042», «8+»)', raw.designer === '12/3' && raw.heldBy === '0042' && raw.age === wanted.age, JSON.stringify([raw.designer, raw.heldBy, raw.age]));
    expect('numbers and checks keep their type', raw.score === 7 && raw.complexity === 2.5 && raw.light === true, JSON.stringify([raw.score, raw.complexity, raw.light]));
    expect('a list is one cell', raw.gameType === wanted.gameType.join(' | '), JSON.stringify(raw.gameType));

    const again = await ask(`${url}?action=getBootstrap`);
    const reread = again.answer?.data?.games?.find(game => game.id === CHECK_ID);
    expect('a fresh read gives the saved game', Boolean(reread) && isDeepStrictEqual(reread, answered));
    expect('no other game changed', isDeepStrictEqual(again.answer?.data?.games?.filter(game => game.id !== CHECK_ID), before.games));

    const emptied = await ask(url, { action: 'updateGame', payload: { id: CHECK_ID, changes: { score: null, age: null, gameType: [] } }, key });
    const cleared = emptied.answer?.data?.game?.values;
    expect('null empties a value: not loaded, never 0', Boolean(cleared) && cleared.score === null && cleared.age === null && cleared.gameType.length === 0);

    for (const [what, changes, code] of [['a score over the maximum is refused', { score: 11 }, 'invalid_value'], ['an option that does not exist is refused', { gameType: ['Nope'] }, 'invalid_value'], ['a field that does not exist is refused', { nope: 1 }, 'unknown_field'], ['the id cannot be changed', { id: 5 }, 'unknown_field']]) {
      const result = await ask(url, { action: 'updateGame', payload: { id: CHECK_ID, changes: { heldBy: 'must not be written', ...changes } }, key });
      expect(what, result.answer?.ok === false && result.answer.errors?.[0]?.code === code, codesOf(result));
    }
    const untouched = (await ask(`${url}?action=getBootstrap`)).answer?.data?.games?.find(game => game.id === CHECK_ID);
    expect('a refused save writes nothing', untouched?.values?.heldBy === '0042', JSON.stringify(untouched?.values?.heldBy));
    expect('a game that does not exist is refused', (await ask(url, { action: 'updateGame', payload: { id: CHECK_ID + 1, changes: { score: 1 } }, key })).answer?.errors?.[0]?.code === 'game_not_found');

    // The layout of the 3D library: saved whole in one request. What the tab held is put back afterwards.
    // Only when asked for: the tab is the one the app saves to, so it must not be in use.
    if (!WITH_LAYOUT) {
      console.log('  ---- saving a layout was NOT tried: pass --layout, and only when nobody is moving boxes.');
    } else if (sheet.tabs[LAYOUT_TAB]) {
      const wanted = { inner: 1000, shelves: 2, spots: { [String(before.games[0].id)]: [10, 18, 1], [String(CHECK_ID)]: [300, 18, 0] } };
      const savedLayout = await ask(url, { action: 'saveLayout', payload: wanted, key });
      expect('a layout is saved in one request', savedLayout.answer?.ok === true && isDeepStrictEqual(savedLayout.answer.data?.layout, wanted), `${codesOf(savedLayout)}, ${savedLayout.took} ms`);
      expect('a fresh read gives the saved layout', isDeepStrictEqual((await ask(`${url}?action=getBootstrap`)).answer?.data?.layout, wanted));
      const cells = (await openSheet()).tabs[LAYOUT_TAB];
      const at = name => cells[0].indexOf(name);
      expect('its cells keep their type', cells.length === 4 && cells[1][at('kind')] === 'room' && cells[1][at('x')] === 1000 && cells[2][at('kind')] === 'box' && cells[2][at('y')] === 18 && cells[2][at('upright')] === true, JSON.stringify(cells.slice(1)));
      for (const [what, payload, code] of [['a layout for a game that does not exist is refused', { ...wanted, spots: { 987654: [0, 0, 0] } }, 'game_not_found'], ['a layout with a place that is not numbers is refused', { ...wanted, spots: { [String(before.games[0].id)]: ['a', 0, 0] } }, 'invalid_value'], ['a layout without its room is refused', { spots: {} }, 'invalid_payload']]) {
        const result = await ask(url, { action: 'saveLayout', payload, key });
        expect(what, result.answer?.ok === false && result.answer.errors?.[0]?.code === code, codesOf(result));
      }
      expect('a layout without the key is refused', (await ask(url, { action: 'saveLayout', payload: wanted })).answer?.errors?.[0]?.code === 'unauthorized');
      expect('a refused layout writes nothing', isDeepStrictEqual((await ask(`${url}?action=getBootstrap`)).answer?.data?.layout, wanted));
    } else {
      console.log(`  ---- the sheet has no ${LAYOUT_TAB} tab: saving a layout was NOT tried.`);
    }
  } finally {
    // The layout tab goes back to exactly what it held.
    if (WITH_LAYOUT && sheet.tabs[LAYOUT_TAB]) {
      const writer = await openSheet({ write: true });
      await writer.api.clear([LAYOUT_TAB]);
      await writer.api.write({ [LAYOUT_TAB]: sheet.tabs[LAYOUT_TAB] });
      expect('the layout tab is back as it was', isDeepStrictEqual((await openSheet()).tabs[LAYOUT_TAB], sheet.tabs[LAYOUT_TAB]));
    }
    // The throwaway row goes, wherever it is now, and the sheet must be back to what it was.
    const now = await openSheet({ write: true });
    const index = now.tabs.Games.findIndex((row, position) => position > 0 && Number(row[header.indexOf('id')]) === CHECK_ID);
    if (index !== -1) await now.api.deleteRows(now.sheets.find(tab => tab.title === 'Games').sheetId, index + 1);
    const after = readWithBackend(collectionTabs((await openSheet()).tabs)).data;
    // The 3D library's layout is saved by whoever is moving boxes right now: unless these checks wrote to it
    // themselves (--layout), a change there is someone using the app, not something these checks did.
    const games = data => ({ ...data, layout: null });
    expect('the throwaway row is gone and the sheet is as it was', WITH_LAYOUT ? isDeepStrictEqual(after, before) : isDeepStrictEqual(games(after), games(before)));
    if (!WITH_LAYOUT && !isDeepStrictEqual(after.layout, before.layout)) console.log('  ---- the layout of the 3D library changed meanwhile: someone is moving boxes. These checks did not touch it.');
  }

  // The tournament: its own reads and saves, on rows of its own (scripts/lib/tournament-checks.mjs).
  await checkTournament({ ask, url, key, expect, openSheet, firstGame: before.games[0].id });

  if (failed > 0) return miss(`${failed} check(s) failed on the ${target} web app.`);
  console.log(`Every check passed on the ${target} web app.`);
}

const [command, ...args] = process.argv.slice(2);
switch (command) {
  case 'push': {
    // --force: without a terminal clasp skips the push, in silence, when the manifest differs from the remote one.
    const output = clasp('push', '--force', '--json');
    if (!output.includes('[') && !output.includes('{')) fail('clasp pushed nothing. Check `npx @google/clasp status` in apps-script/.');
    console.log(`Pushed: ${maskIds(output.trim()).slice(0, 600)}`);
    break;
  }
  case 'version': {
    const answer = claspJson(clasp('create-version', textArg(args[0]), '--json'));
    console.log(`Version ${answer.versionNumber ?? answer.version ?? JSON.stringify(answer)} created.`);
    break;
  }
  case 'deploy': {
    if (liveUrl()) fail(`.env already has ${URL_NAME}: the web app exists. Use promote, or the app's address would change.`);
    const answer = claspJson(clasp('create-deployment', '-V', versionArg(args[0]), '-d', textArg(args[1]), '--json'));
    const id = answer.deploymentId ?? answer.id;
    if (!id) fail(`clasp created no deployment: ${maskIds(JSON.stringify(answer))}`);
    const line = `${URL_NAME}=${urlOf(id)}\n`;
    writeFileSync(ENV_FILE, `${existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8').replace(/\n?$/, '\n') : '# The backend the app talks to. Ignored by git: never commit it.\n'}${line}`);
    console.log(`Web app created on version ${args[0]}. Its address is in .env (${URL_NAME}).`);
    break;
  }
  case 'test-deploy': {
    const version = versionArg(args[0]);
    if (testId()) {
      clasp('update-deployment', testId(), '-V', version, '-d', `test of version ${version}`, '--json');
      console.log(`The temporary web app is now on version ${version}.`);
    } else {
      const answer = claspJson(clasp('create-deployment', '-V', version, '-d', `test of version ${version}`, '--json'));
      const id = answer.deploymentId ?? answer.id;
      if (!id) fail(`clasp created no deployment: ${maskIds(JSON.stringify(answer))}`);
      writeFileSync(TEST_FILE, `${id}\n`);
      console.log(`Temporary web app created on version ${version}.`);
    }
    await checks('test');
    break;
  }
  case 'checks':
    await checks(args[0] ?? 'live');
    break;
  case 'undeploy-test': {
    if (!testId()) fail('There is no temporary web app.');
    clasp('delete-deployment', testId());
    rmSync(TEST_FILE);
    console.log('The temporary web app is gone.');
    break;
  }
  case 'promote': {
    const id = deploymentIdOf(liveUrl());
    if (!id) fail(`.env has no ${URL_NAME}: create the web app first with deploy.`);
    clasp('update-deployment', id, '-V', versionArg(args[0]), '-d', textArg(args[1]), '--json');
    console.log(`The web app is now on version ${args[0]}.`);
    break;
  }
  case 'check':
    await check();
    break;
  default:
    fail('Usage: npm run backend:release -- push | version "what" | test-deploy <n> | checks [test|live] | promote <n> "what" | undeploy-test | check');
}
