import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSeed } from '../scripts/import/build.mjs';
import { LIST_SEPARATOR, seedToTabs, tabsToCollection } from '../scripts/lib/tabs.mjs';
import { corrections, exported } from './fixtures/miniExport.mjs';

// The collection goes to the sheet and comes back the same: empty, zero and "checked, none" are three different things.

const seed = () => buildSeed(exported(), corrections()).seed;
const column = (tab, name) => tab[0].indexOf(name);

test('there and back, nothing changes', () => {
  const { collection, issues } = tabsToCollection(seedToTabs(seed()));
  assert.deepEqual(collection, seed());
  assert.deepEqual(issues, []);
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
  const { collection } = tabsToCollection(seedToTabs(seed()));
  const [first, second, third] = collection.games;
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
  assert.deepEqual(tabsToCollection(tabs).collection.games[2].values.gameType, ['Puzzle', 'Party']);
});

test('columns are read by name: another order and an unknown column change nothing', () => {
  const tabs = seedToTabs(seed());
  const shuffled = { ...tabs, Games: tabs.Games.map((row, index) => [index === 0 ? 'somethingElse' : 'x', ...row.slice().reverse()]) };
  assert.deepEqual(tabsToCollection(shuffled).collection, seed());
});

test('what Sheets does to cells by hand is read anyway', () => {
  const tabs = seedToTabs(seed());
  const row = tabs.Games[1];
  row[column(tabs.Games, 'active')] = 'TRUE';
  row[column(tabs.Games, 'minutes')] = '30';
  row[column(tabs.Games, 'name')] = 7;
  const { collection } = tabsToCollection(tabs);
  assert.equal(collection.games[0].active, true);
  assert.equal(collection.games[0].values.minutes, 30);
  assert.equal(collection.games[0].name, '7', 'a name that is a number is still text');
});

test('a bad row is reported and the rest still loads', () => {
  const tabs = seedToTabs(seed());
  tabs.Games.push([...tabs.Games[1]]);
  tabs.Games[2][column(tabs.Games, 'minutes')] = 'mucho';
  tabs.Related.push([99, 42, 'Expansions', 'Lost', '', 'Neutral', '', '', 1]);
  const { collection, issues } = tabsToCollection(tabs);
  assert.equal(collection.games.length, 3);
  assert.equal(collection.games[1].values.minutes, null);
  assert.deepEqual(issues.map(issue => issue.code).sort(), ['broken_reference', 'duplicate_id', 'invalid_number']);
});
