import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSeed } from '../scripts/import/build.mjs';
import { TOURNAMENT_TABS, seedToTabs } from '../scripts/lib/tabs.mjs';
import { collectionTabs, differences, planTournamentColumns, planTournamentTabs, readTournamentWithBackend, readWithBackend, textColumns } from '../scripts/sheets.mjs';
import { corrections, exported } from './fixtures/miniExport.mjs';

// The parts of `npm run sheets` that need no network: what gets the text format, and how a sheet is compared.

const seed = () => buildSeed(exported(), corrections()).seed;

test('text columns: names, options, links and lists, never numbers or checkboxes', () => {
  const tabs = seedToTabs(seed());
  const text = textColumns(tabs, seed().fields);
  const names = tab => text[tab].map(index => tabs[tab][0][index]);
  assert.deepEqual(names('Options'), ['set', 'label', 'labelEs', 'color']);
  assert.deepEqual(names('Related'), ['category', 'name', 'status', 'note', 'link']);
  for (const column of ['name', 'emoji', 'addedAt', 'age', 'extras', 'manual', 'designer', 'companionApp']) assert.ok(names('Games').includes(column), column);
  for (const column of ['id', 'active', 'score', 'minutes', 'light', 'year']) assert.ok(!names('Games').includes(column), column);
});

test('a sheet that holds the collection has no differences', () => {
  const answer = readWithBackend(seedToTabs(seed()));
  assert.deepEqual(differences(seed(), answer.data), []);
});

test('a changed value, a missing game and a lost option are named', () => {
  const tabs = seedToTabs(seed());
  tabs.Games[1][tabs.Games[0].indexOf('score')] = 3;
  tabs.Games.pop();
  tabs.Options.pop();
  const found = differences(seed(), readWithBackend(tabs).data);
  assert.ok(found.some(line => line.includes('Game 1 (eL PriMeRo), score: 3, expected 8')));
  assert.ok(found.some(line => line.includes('Game 3 (Third) is missing')));
  assert.ok(found.some(line => line.startsWith('options:')));
});

test('a column number becomes its letters', async () => {
  const { columnLetters } = await import('../scripts/sheets.mjs');
  assert.deepEqual([1, 2, 26, 27, 38, 52, 53, 702, 703].map(columnLetters), ['A', 'B', 'Z', 'AA', 'AL', 'AZ', 'BA', 'ZZ', 'AAA']);
});

test('the tournament\'s tabs: only the missing ones are added, with their header, and their text columns as plain text', () => {
  const plan = planTournamentTabs(['Fields', 'Games', 'People']);
  assert.deepEqual(plan.missing, ['Events', 'Plays']);
  assert.deepEqual(plan.create.map(request => request.addSheet.properties.title), ['Events', 'Plays']);
  assert.deepEqual(plan.headers.map(block => [block.title, block.row, block.values[0][0]]), [['Events', 1, 'id'], ['Plays', 1, 'id']]);
  const text = plan.asText({ Events: 11, Plays: 12 });
  const columnsOf = sheetId => text.filter(request => request.repeatCell.range.sheetId === sheetId).map(request => request.repeatCell.range.startColumnIndex);
  assert.deepEqual(columnsOf(11).map(index => TOURNAMENT_TABS.Events[index]), ['id', 'name', 'date', 'participants', 'games', 'token']);
  assert.deepEqual(columnsOf(12).map(index => TOURNAMENT_TABS.Plays[index]), ['id', 'date', 'eventId', 'results', 'note', 'source', 'sheet', 'addedAt', 'updatedAt', 'token']);
  assert.deepEqual(planTournamentTabs(['People', 'Events', 'Plays']).missing, []);
});

test('a column the tournament gained is added at the end of the header of a tab that is already there, as text', () => {
  const tabs = { People: [['id', 'name', 'color', 'active', 'token'], ['P1', 'Ant', 'red', true, '']], Events: [TOURNAMENT_TABS.Events], Plays: [TOURNAMENT_TABS.Plays] };
  const sheets = [{ title: 'People', sheetId: 7, gridProperties: { columnCount: 5 } }, { title: 'Events', sheetId: 8, gridProperties: { columnCount: 10 } }];
  const plan = planTournamentColumns(tabs, sheets);
  assert.deepEqual(plan.missing, [{ title: 'People', column: 'color2', at: 6 }]);
  assert.deepEqual(plan.headers, [{ title: 'People', row: 1, column: 6, values: [['color2']] }]);
  assert.deepEqual(plan.grow, [{ appendDimension: { sheetId: 7, dimension: 'COLUMNS', length: 1 } }], 'the grid gets the column it lacks');
  assert.deepEqual(plan.asText.map(request => [request.repeatCell.range.sheetId, request.repeatCell.range.startColumnIndex, request.repeatCell.range.endColumnIndex]), [[7, 5, 6]]);
  const wide = planTournamentColumns(tabs, [{ title: 'People', sheetId: 7, gridProperties: { columnCount: 7 } }]);
  assert.deepEqual(wide.grow, []);
  assert.deepEqual(planTournamentColumns({ People: [TOURNAMENT_TABS.People], Events: [TOURNAMENT_TABS.Events], Plays: [TOURNAMENT_TABS.Plays] }, sheets).missing, []);
  assert.deepEqual(planTournamentColumns({ Games: [['id']] }, sheets).missing, [], 'a tab that is not there is not its business');
});

test('the backend\'s code is given the tabs it knows, the tournament\'s among them, and no other', () => {
  const tabs = { ...seedToTabs(seed()), People: [TOURNAMENT_TABS.People], Plays: [TOURNAMENT_TABS.Plays], 'Notas de Ángela': [['x']] };
  assert.deepEqual(Object.keys(collectionTabs(tabs)), ['Fields', 'Options', 'Games', 'Related', 'People', 'Plays']);
  assert.equal(readTournamentWithBackend(collectionTabs(tabs)).data.ready, false, 'with one of the three missing it is not ready');
});
