import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { buildSeed, checkSeed } from '../scripts/import/build.mjs';
import { EXPECTED, allCorrections, checkExport, defaultExportFolder, readCorrections, readExport, readUpdates, withNewGames } from '../scripts/import-notion.mjs';
import { seedToTabs } from '../scripts/lib/tabs.mjs';
import { loadBackend } from './backend/harness.mjs';
import { corrections, exported } from './fixtures/miniExport.mjs';

// The import rules of docs/IMPORTACION.md, on a small made-up export.

const build = (change = {}) => buildSeed({ ...exported(), ...change }, corrections());
const gameOf = (seed, id) => seed.games.find(game => game.id === id);

test('empty is not zero: a number nobody loaded stays empty, and Replay 0 stays 0', () => {
  const { seed } = build();
  assert.equal(gameOf(seed, 1).values.replay, 0);
  assert.equal(gameOf(seed, 2).values.replay, null);
  assert.equal(gameOf(seed, 2).values.score, null);
  assert.equal(gameOf(seed, 2).values.bestPlayers, null);
});

test('names keep their exact capitals, and the id is the game number, not the Notion id', () => {
  const { seed } = build();
  assert.equal(gameOf(seed, 1).name, 'eL PriMeRo');
  assert.deepEqual(seed.games.map(game => game.id), [1, 2, 3]);
});

test('extreme values pass as they are', () => {
  const { seed } = build();
  assert.equal(gameOf(seed, 2).values.minutes, 40000);
  assert.equal(gameOf(seed, 2).values.maxPlayers, 100);
});

test('Companion App: "No." is "looked for, there is none", and a name that is only the link is dropped', () => {
  const { seed, notes } = build();
  assert.equal(gameOf(seed, 1).values.companionApp, '-');
  assert.equal(gameOf(seed, 2).values.companionAppName, '');
  assert.equal(notes.length, 1);
  assert.equal(gameOf(seed, 3).values.companionAppName, 'Notes — Android');
});

test('related products are rows with a state, and "looked for" survives without rows', () => {
  const { seed } = build();
  assert.equal(seed.related.length, 2);
  assert.deepEqual(seed.related.map(item => [item.gameId, item.category, item.status]), [[1, 'Expansions', 'Not interested'], [1, 'Sequels', 'Owned']]);
  assert.equal(seed.related[1].note, 'una nota');
  assert.equal(gameOf(seed, 2).relatedChecked, true);
  assert.equal(gameOf(seed, 3).relatedChecked, false);
});

test('corrections go on top: values, a name, an emoji and a related product', () => {
  const { seed, applied } = build();
  assert.deepEqual(gameOf(seed, 1).values.extras, ['-']);
  assert.equal(gameOf(seed, 2).values.complexity, 1.5);
  assert.equal(gameOf(seed, 3).name, 'Third');
  assert.equal(gameOf(seed, 2).emoji, '🪃');
  assert.equal(gameOf(seed, 2).values.spielDesJahres, '-');
  assert.equal(seed.related[0].year, 2021);
  assert.equal(seed.related[1].link, 'https://stable.example.com/x');
  assert.equal(applied.filter(item => item.group === 'defaults').length, 3);
});

test('a correction that no longer finds what it expected stops the import', () => {
  const changed = exported();
  changed.games[1].propiedades.Complexity = 3;
  assert.throws(() => buildSeed(changed, corrections()), /expected 1\.12 and found 3/);
});

test('publishers: one spelling in the values and in the list, one catalogue, unused Edition options left out', () => {
  const { seed } = build();
  assert.equal(gameOf(seed, 1).values.editionPublisher, 'ACME GAMES');
  const catalogue = seed.options.filter(option => option.set === 'publisher');
  assert.deepEqual(catalogue.map(option => option.label), ['-', '🏴‍☠️', 'ACME GAMES', 'Beta', 'Zeta']);
  assert.equal(catalogue.find(option => option.label === 'ACME GAMES').color, 'red', 'the colour of the spelling that stays');
  assert.equal(catalogue.find(option => option.label === 'Zeta').color, 'blue', 'Original before Edition');
  assert.equal(catalogue.find(option => option.label === '-').none, true);
  assert.deepEqual(seed.fields.filter(field => field.optionSet === 'publisher').map(field => field.id), ['originalPublisher', 'editionPublisher', 'localPublisher']);
});

test('new fields: every game starts as Ángela\'s, at home, without an original name', () => {
  const { seed } = build();
  assert.equal(gameOf(seed, 1).values.owner, 'Ángela');
  assert.equal(gameOf(seed, 1).values.heldBy, '');
  assert.equal(gameOf(seed, 1).values.originalName, '');
  assert.equal(seed.fields.find(field => field.id === 'score').help, 'Personal, 0 a 10.');
});

test('the controls pass on a good import and name what is wrong on a bad one', () => {
  const { seed } = build();
  assert.deepEqual(checkSeed(seed, exported(), corrections(), { games: 3, related: 2, withoutScore: 1, withoutReplay: 1, replayZero: 1 }), []);

  const withoutEmojiFix = { ...corrections(), defaults: [] };
  const repeated = buildSeed(exported(), withoutEmojiFix).seed;
  const failures = checkSeed(repeated, exported(), withoutEmojiFix, { games: 4 });
  assert.ok(failures.some(failure => failure.includes('Games: 3, expected 4')));
  assert.ok(failures.some(failure => failure.includes('Emoji 🎲 is repeated')));
});

test('an option the game uses and its list lacks is caught', () => {
  const changed = exported();
  changed.games[0].propiedades['Game Type'] = ['Strategy', 'Unknown Type'];
  const { seed } = buildSeed(changed, corrections());
  assert.ok(checkSeed(seed, changed, corrections()).some(failure => failure.includes('«Unknown Type» is not an option')));
});

test('a column the importer does not know stops it, so nothing is dropped in silence', () => {
  const changed = exported();
  changed.fields.campos.push({ nombre: 'New Column', tipo: 'text' });
  assert.throws(() => buildSeed(changed, corrections()), /does not know: «New Column»/);
});

// The real export lives outside the repo. On a machine that has it, the whole import must pass its controls.
test('the real export passes every control', { skip: !existsSync(defaultExportFolder()) && 'the Notion export is not on this machine' }, () => {
  const exportedNow = readExport(defaultExportFolder());
  assert.deepEqual(checkExport(exportedNow), [], 'the export is the one of 2026-12-11');
  const real = withNewGames(exportedNow, readUpdates());
  const everything = allCorrections(readCorrections(), readUpdates());
  const { seed } = buildSeed(real, everything);
  assert.deepEqual(checkSeed(seed, real, everything, EXPECTED), []);
  assert.equal(seed.games.at(-1).name, 'Jardines de Bolsillo', 'the game added in Notion after the export is the last one');
  assert.equal(seed.games.at(-1).id, 114);
  assert.deepEqual([39, 60, 102, 103, 111].map(id => seed.games.find(game => game.id === id).name), ['BLEFF', 'TORITO', 'Wingspan', 'FLIP 7', '5 TORRES'], 'the tournament games keep their numbers');
  const answer = loadBackend({ tabs: seedToTabs(seed) }).get('getBootstrap');
  assert.deepEqual(answer.data, { ...seed, layout: null }, 'and the backend reads the whole collection back from the sheet the same');
  assert.deepEqual(answer.errors, []);
});

test('complexity goes by halves: any other value is caught', () => {
  const withoutFix = { ...corrections(), decided: corrections().decided.filter(item => item.field !== 'complexity') };
  const { seed } = buildSeed(exported(), withoutFix);
  assert.ok(checkSeed(seed, exported(), withoutFix).some(failure => failure.includes('Complexity 1.12 is not a half')));
});

// What changed in Notion after the export goes on top of it, without touching the export.
const newGame = (numero, id_notion) => ({ ...exported().games[0], numero, id_notion, nombre: 'Brand New', emoji: '🌼', relacionados: [] });

test('a game added in Notion after the export takes the next number', () => {
  const source = withNewGames(exported(), { games: [newGame(4, 99)] });
  assert.deepEqual(source.games.map(game => game.numero), [1, 2, 3, 4]);
  assert.equal(exported().games.length, 3, 'and the export itself is not changed');
});

test('a new game the export already has, or with the wrong number, stops the import', () => {
  assert.throws(() => withNewGames(exported(), { games: [newGame(4, 4)] }), /already in the export/);
  assert.throws(() => withNewGames(exported(), { games: [newGame(7, 99)] }), /the next number is 4/);
});

test('values edited in Notion go on before the corrections, and are checked the same way', () => {
  const edited = allCorrections(corrections(), { changes: [{ game: 3, field: 'score', from: 5, to: 9 }] });
  const { seed, applied } = buildSeed(exported(), edited);
  assert.equal(gameOf(seed, 3).values.score, 9);
  assert.equal(applied[0].group, 'notion');
  assert.throws(() => buildSeed(exported(), allCorrections(corrections(), { changes: [{ game: 3, field: 'score', from: 1, to: 9 }] })), /expected 1 and found 5/);
});

test('the export is recognised by its own counts', () => {
  assert.deepEqual(checkExport(exported(), { games: 3, related: 2, withoutScore: 1, withoutReplay: 1, replayZero: 1 }), []);
  assert.ok(checkExport(exported(), { games: 113 })[0].includes('games = 3, expected 113'));
});
