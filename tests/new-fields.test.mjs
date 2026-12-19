import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSeed } from '../scripts/import/build.mjs';
import { planNewFields } from '../scripts/lib/new-fields.mjs';
import { seedToTabs } from '../scripts/lib/tabs.mjs';
import { corrections, exported } from './fixtures/miniExport.mjs';

// Adding fields to the sheet (npm run sheets -- add-fields): it only adds, and it reads back the same.

const tabs = () => seedToTabs(buildSeed(exported(), corrections()).seed);
const FILE = {
  fields: [
    { id: 'boxLong', label: 'Box: long side (mm)', labelEs: 'Caja: lado largo (mm)', type: 'number', group: 'box', min: 1, step: 1 },
    { id: 'boxColor', label: 'Box: colour', type: 'text', group: 'box', help: 'A colour as #rrggbb.' },
  ],
  values: { 1: { boxLong: 175, boxColor: '#3a2420' }, 3: { boxLong: 88 } },
};

function written(before, plan) {
  const after = Object.fromEntries(Object.entries(before).map(([title, rows]) => [title, rows.map(row => [...row])]));
  for (const block of plan.blocks) block.values.forEach((row, r) => row.forEach((value, c) => {
    while (after[block.title].length < block.row + r) after[block.title].push([]);
    after[block.title][block.row - 1 + r][block.column - 1 + c] = value;
  }));
  return after;
}

test('new fields go after the last row of Fields and the last column of Games', () => {
  const before = tabs();
  const plan = planNewFields(before, FILE);
  assert.deepEqual(plan.problems, []);
  const [fieldRows, gameColumns] = plan.blocks;
  assert.deepEqual([fieldRows.title, fieldRows.row, fieldRows.column, fieldRows.values.length], ['Fields', before.Fields.length + 1, 1, 2]);
  assert.deepEqual([gameColumns.title, gameColumns.row, gameColumns.column], ['Games', 1, before.Games[0].length + 1]);
  assert.deepEqual(gameColumns.values, [['boxLong', 'boxColor'], [175, '#3a2420'], ['', ''], [88, '']], 'a game without a value keeps an empty cell, never 0');
  const header = before.Fields[0];
  assert.equal(fieldRows.values[0][header.indexOf('order')], Math.max(...before.Fields.slice(1).map(row => row[header.indexOf('order')])) + 1);
  assert.deepEqual(plan.textColumns, [{ title: 'Games', column: before.Games[0].length + 2 }], 'only the text field needs the plain-text format');
});

test('what is written reads back the same, and nothing that was there changes', () => {
  const before = tabs();
  const plan = planNewFields(before, FILE);
  assert.deepEqual(plan.verify(written(before, plan)), []);
  assert.notDeepEqual(plan.verify(before), [], 'nothing written is not fine');
  const damaged = written(before, plan);
  damaged.Games[2][before.Games[0].indexOf('name')] = 'changed';
  assert.ok(plan.verify(damaged).some(text => /Game 2 changed/.test(text)));
});

test('what does not fit is not added, and it says why', () => {
  const problems = file => planNewFields(tabs(), { ...FILE, ...file }).problems.join(' | ');
  assert.match(problems({ fields: [{ ...FILE.fields[0], id: 'score' }] }), /already exists/);
  assert.match(problems({ fields: [{ ...FILE.fields[0], id: 'Box Long' }] }), /letters and digits/);
  assert.match(problems({ fields: [{ ...FILE.fields[0], type: 'colour' }] }), /the type is one of/);
  assert.match(problems({ fields: [{ ...FILE.fields[0], label: '' }] }), /needs a label/);
  assert.match(problems({ fields: [{ id: 'shape', label: 'Shape', type: 'select', group: 'box' }], values: {} }), /no list of options called «shape»/);
  assert.match(problems({ values: { 1: { boxLong: 0 } } }), /boxLong: el mínimo es 1/);
  assert.match(problems({ values: { 1: { boxLong: 17.5 } } }), /boxLong: va un número entero/);
  assert.match(problems({ values: { 99: { boxLong: 10 } } }), /no game 99/);
  assert.match(problems({ values: { 1: { score: 3 } } }), /not one of the new fields/);
});
