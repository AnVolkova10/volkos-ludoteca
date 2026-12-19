import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSeed } from '../scripts/import/build.mjs';
import { FIELD_COLUMNS, GAME_COLUMNS, LIST_SEPARATOR, OPTION_COLUMNS, RELATED_COLUMNS, TAB_NAMES, seedToTabs } from '../scripts/lib/tabs.mjs';
import { loadBackend } from './backend/harness.mjs';
import { corrections, exported } from './fixtures/miniExport.mjs';

// The collection goes to the sheet and the backend reads it back the same: empty, zero and "checked, none" are three
// different things. The writer is scripts/lib/tabs.mjs; the reader is the backend itself (apps-script/).

const seed = () => buildSeed(exported(), corrections()).seed;
const column = (tab, name) => tab[0].indexOf(name);
const read = tabs => loadBackend({ tabs }).get('getBootstrap');

test('there and back, nothing changes', () => {
  const answer = read(seedToTabs(seed()));
  assert.equal(answer.ok, true);
  assert.deepEqual(answer.data, { ...seed(), layout: null });
  assert.deepEqual(answer.errors, []);
});

test('the writer and the backend agree on the tabs and their columns', () => {
  const backend = loadBackend();
  assert.deepEqual(TAB_NAMES, ['TAB_FIELDS', 'TAB_OPTIONS', 'TAB_GAMES', 'TAB_RELATED'].map(name => backend.config(name)));
  assert.deepEqual(FIELD_COLUMNS, backend.config('FIELD_COLUMNS'));
  assert.deepEqual(OPTION_COLUMNS, backend.config('OPTION_COLUMNS'));
  assert.deepEqual(GAME_COLUMNS, backend.config('GAME_COLUMNS'));
  assert.deepEqual(RELATED_COLUMNS, backend.config('RELATED_COLUMNS'));
  assert.equal(LIST_SEPARATOR.trim(), backend.config('LIST_SEPARATOR'));
});

test('in the sheet: an empty number is an empty cell, 0 is 0, and "-" is "-"', () => {
  const tabs = seedToTabs(seed());
  const [, first, second] = tabs.Games;
  assert.equal(second[column(tabs.Games, 'score')], '');
  assert.equal(first[column(tabs.Games, 'replay')], 0);
  assert.equal(first[column(tabs.Games, 'extras')], '-');
  assert.equal(first[column(tabs.Games, 'companionApp')], '-');
  assert.equal(second[column(tabs.Games, 'companionAppName')], '');
});

test('and back from the sheet: empty stays empty, 0 stays 0, "-" stays "-"', () => {
  const [first, second, third] = read(seedToTabs(seed())).data.games;
  assert.equal(second.values.score, null);
  assert.equal(first.values.replay, 0);
  assert.deepEqual(first.values.extras, ['-']);
  assert.equal(second.values.spielDesJahres, '-');
  assert.equal(first.values.light, false);
  assert.equal(third.values.light, true);
});

test('a list is one cell, its options joined', () => {
  const tabs = seedToTabs(seed());
  assert.equal(tabs.Games[3][column(tabs.Games, 'gameType')], ['Puzzle', 'Party'].join(LIST_SEPARATOR));
  assert.deepEqual(read(tabs).data.games[2].values.gameType, ['Puzzle', 'Party']);
});

test('columns are read by name: another order and an unknown column change nothing', () => {
  const tabs = seedToTabs(seed());
  const shuffled = { ...tabs, Games: tabs.Games.map((row, index) => [index === 0 ? 'somethingElse' : 'x', ...row.slice().reverse()]) };
  assert.deepEqual(read(shuffled).data, { ...seed(), layout: null });
});

test('what Sheets does to cells by hand is read anyway', () => {
  const tabs = seedToTabs(seed());
  const row = tabs.Games[1];
  row[column(tabs.Games, 'active')] = 'TRUE';
  row[column(tabs.Games, 'minutes')] = '30';
  row[column(tabs.Games, 'name')] = 7;
  row[column(tabs.Games, 'addedAt')] = new Date('2026-01-01T03:00:00.000Z');
  const [game] = read(tabs).data.games;
  assert.equal(game.active, true);
  assert.equal(game.values.minutes, 30);
  assert.equal(game.name, '7', 'a name that is a number is still text');
  assert.equal(game.addedAt, '2026-01-01T03:00:00.000Z', 'a cell turned into a date is still text');
});

test('a bad row is reported and the rest still loads', () => {
  const tabs = seedToTabs(seed());
  tabs.Games.push([...tabs.Games[1]]);
  tabs.Games[2][column(tabs.Games, 'minutes')] = 'mucho';
  tabs.Games.push(tabs.Games[0].map(() => ''));
  tabs.Related.push([99, 42, 'Expansions', 'Lost', '', 'Neutral', '', '', 1]);
  const answer = read(tabs);
  assert.equal(answer.ok, true);
  assert.equal(answer.meta.hasWarnings, true);
  assert.equal(answer.data.games.length, 3, 'the repeated id shows once, and the empty row is not a game');
  assert.equal(answer.data.games[1].values.minutes, null);
  assert.deepEqual(answer.errors.map(issue => issue.code).sort(), ['broken_reference', 'duplicate_id', 'invalid_number']);
});

test('a missing tab is an error, and no half collection is answered', () => {
  const { Related, ...withoutRelated } = seedToTabs(seed());
  assert.ok(Related);
  const answer = read(withoutRelated);
  assert.equal(answer.ok, false);
  assert.equal(answer.data, null);
  assert.equal(answer.errors[0].code, 'missing_tab');
});

test('an empty spreadsheet says which tabs it lacks', () => {
  const answer = read({ 'Hoja 1': [] });
  assert.equal(answer.ok, false);
  assert.deepEqual(answer.errors.map(issue => issue.code), ['missing_tab', 'missing_tab', 'missing_tab', 'missing_tab']);
});
