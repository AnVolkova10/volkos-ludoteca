import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSeed } from '../scripts/import/build.mjs';
import { planNewGame } from '../scripts/lib/new-game.mjs';
import { seedToTabs } from '../scripts/lib/tabs.mjs';
import { corrections, exported } from './fixtures/miniExport.mjs';

// Adding a game to the sheet (npm run sheets -- add-game): it only adds, and it reads back the same.

const tabs = () => seedToTabs(buildSeed(exported(), corrections()).seed);
const NOW = new Date('2026-12-20T15:00:00.000Z');
const GAME = {
  name: 'CASCADIA', emoji: '🦌', relatedChecked: true,
  values: { minPlayers: 1, maxPlayers: 4, minutes: 45, age: '10+', complexity: 2, gameType: ['Strategy', 'Puzzle'], playerMode: ['Solo', 'Competitive'], light: true, designer: 'Randy Flynn', year: 2021, companionApp: '-', extras: ['Tokens x20'], manual: 'https://example.com/cascadia.pdf' },
  related: [{ category: 'Expansions', name: 'Cascadia: Landmarks', year: 2022, status: 'Neutral', note: '', link: 'https://example.com/landmarks' }],
  newOptions: [{ set: 'extras', label: 'Tokens x20', color: 'green' }],
};

// What the sheet holds after the rows of a plan are written where the plan says.
function written(before, plan) {
  const after = Object.fromEntries(Object.entries(before).map(([title, rows]) => [title, rows.map(row => [...row])]));
  for (const block of plan.blocks) block.values.forEach((row, index) => { after[block.title][block.row - 1 + index] = row; });
  return after;
}

test('a new game gets the next number, today\'s date, and goes after the last row of each tab', () => {
  const before = tabs();
  const plan = planNewGame(before, GAME, NOW);
  assert.deepEqual(plan.problems, []);
  assert.equal(plan.id, 4);
  assert.deepEqual(plan.blocks.map(block => [block.title, block.row, block.values.length]), [['Games', 5, 1], ['Related', 4, 1], ['Options', before.Options.length + 1, 1]]);
  const header = before.Games[0];
  const row = plan.blocks[0].values[0];
  assert.equal(row[header.indexOf('id')], 4);
  assert.equal(row[header.indexOf('addedAt')], '2026-12-20');
  assert.equal(row[header.indexOf('updatedAt')], '2026-12-20T15:00:00.000Z');
  assert.equal(row[header.indexOf('active')], true);
  assert.equal(row[header.indexOf('gameType')], 'Strategy | Puzzle');
  assert.equal(row[header.indexOf('score')], '', 'a number nobody gave stays empty, never 0');
  assert.equal(row[header.indexOf('owner')], 'Ángela', 'a game is Ángela\'s unless the file says otherwise');
  assert.match(plan.summary.join('\n'), /left empty: .*score/);
});

test('what is written reads back the same with the backend, and nothing else changes', () => {
  const before = tabs();
  const plan = planNewGame(before, GAME, NOW);
  assert.deepEqual(plan.verify(written(before, plan)), []);
  // Had a row gone missing, or another game changed, it would say so.
  assert.notDeepEqual(plan.verify(before), []);
  const damaged = written(before, plan);
  damaged.Games[1][before.Games[0].indexOf('name')] = 'changed';
  assert.ok(plan.verify(damaged).some(text => /Another game changed/.test(text)));
});

test('the number is never reused: it follows the highest one, also when that game is archived', () => {
  const before = tabs();
  const header = before.Games[0];
  before.Games[3][header.indexOf('id')] = 40;
  before.Games[3][header.indexOf('active')] = false;
  assert.equal(planNewGame(before, GAME, NOW).id, 41);
});

test('a row left by an unfinished backend check stops the add, and never moves the numbering', () => {
  const before = tabs();
  const header = before.Games[0];
  before.Games.push(header.map(column => ({ id: 999999, name: 'zz backend check', emoji: '🧪', active: false })[column] ?? ''));
  const plan = planNewGame(before, GAME, NOW);
  assert.equal(plan.id, 4);
  assert.match(plan.problems.join(' | '), /Row 999999 is in Games/);
});

test('a game that does not fit is not added, and it says everything that is wrong', () => {
  const problemsOf = change => planNewGame(tabs(), { ...GAME, ...change }, NOW).problems.join(' | ');
  assert.match(problemsOf({ name: '' }), /needs a name/);
  assert.match(problemsOf({ name: 'Third' }), /already a game called «Third»/);
  assert.match(problemsOf({ emoji: '🧩' }), /already the one of «Third»/);
  assert.match(problemsOf({ values: { ...GAME.values, score: 11 } }), /score: el máximo es 10/);
  assert.match(problemsOf({ values: { ...GAME.values, complexity: 2.3 } }), /complexity/);
  assert.match(problemsOf({ values: { ...GAME.values, gameType: ['Nope'] } }), /gameType: «Nope» no es una opción/);
  assert.match(problemsOf({ values: { ...GAME.values, weight: 3 } }), /«weight» is not a field/);
  assert.match(problemsOf({ newOptions: [] }), /extras: «Tokens x20» no es una opción/);
  assert.match(problemsOf({ newOptions: [{ set: 'extras', label: 'Dice d6 x2' }] }), /already exists/);
  assert.match(problemsOf({ newOptions: [{ set: 'toys', label: 'x' }] }), /no list of options called «toys»/);
  assert.match(problemsOf({ newOptions: [{ set: 'extras', label: 'a | b' }] }), /cannot contain/);
  assert.match(problemsOf({ related: [{ category: 'Toys', name: 'x', status: 'Neutral' }] }), /category must be one of/);
  assert.match(problemsOf({ related: [{ category: 'Expansions', name: 'x', status: 'Lost' }] }), /status must be one of/);
  assert.match(problemsOf({ relatedChecked: false }), /relatedChecked is false/);
});

test('without related products, relatedChecked says whether they were looked for', () => {
  const before = tabs();
  const header = before.Games[0];
  const none = planNewGame(before, { ...GAME, related: [], relatedChecked: true }, NOW);
  assert.equal(none.blocks[0].values[0][header.indexOf('relatedChecked')], true);
  const unknown = planNewGame(before, { ...GAME, related: undefined, relatedChecked: undefined }, NOW);
  assert.equal(unknown.blocks[0].values[0][header.indexOf('relatedChecked')], false);
  assert.match(unknown.summary.join('\n'), /not looked up yet/);
});
