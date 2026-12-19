import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSeed } from '../scripts/import/build.mjs';
import { seedToTabs } from '../scripts/lib/tabs.mjs';
import { createBackend } from '../scripts/local-backend.mjs';
import { loadBackend } from './backend/harness.mjs';
import { corrections, exported } from './fixtures/miniExport.mjs';

// The backend's entry points (apps-script/Router.gs): what it answers and what it refuses.

const seed = () => buildSeed(exported(), corrections()).seed;
const tabs = () => seedToTabs(seed());

test('getBootstrap brings the whole collection in one answer', () => {
  const answer = loadBackend({ tabs: tabs() }).get('getBootstrap');
  assert.equal(answer.ok, true);
  assert.deepEqual(Object.keys(answer.data), ['fields', 'options', 'games', 'related', 'layout']);
  assert.equal(answer.data.layout, null, 'without the Layout tab there is no layout, and that is not an error');
  assert.equal(answer.data.games.length, 3);
  assert.equal(answer.meta.action, 'getBootstrap');
  assert.equal(answer.meta.hasWarnings, false);
  assert.ok(!Number.isNaN(Date.parse(answer.meta.timestamp)));
});

test('the local backend is this same code, over the imported collection', () => {
  assert.deepEqual(createBackend(seed()).get('getBootstrap').data, { ...seed(), layout: null });
});

test('without an action, or with one it does not know, it refuses with no data', () => {
  const backend = loadBackend({ tabs: tabs() });
  assert.equal(backend.get(undefined).errors[0].code, 'missing_action');
  const unknown = backend.get('deleteEverything');
  assert.equal(unknown.ok, false);
  assert.equal(unknown.data, null);
  assert.equal(unknown.errors[0].code, 'unsupported_action');
});

test('a save is never taken as a GET, and an action nobody knows is refused as a POST', () => {
  const backend = loadBackend({ tabs: tabs(), properties: { SPREADSHEET_ID: 'x', WRITE_KEY: 'k' } });
  assert.equal(backend.get('updateGame', { id: '1', key: 'k' }).errors[0].code, 'unsupported_action');
  assert.equal(backend.post('saveEverything', {}, 'k').errors[0].code, 'unsupported_action');
  assert.equal(backend.post('getBootstrap', {}, 'k').errors[0].code, 'unsupported_action');
  assert.deepEqual(backend.writes('Games'), []);
});

test('SPREADSHEET_ID may be the id or the whole address of the spreadsheet', () => {
  for (const value of ['abc-123_XYZ', 'https://docs.google.com/spreadsheets/d/abc-123_XYZ/edit?gid=0#gid=0', '  abc-123_XYZ  ']) {
    const backend = loadBackend({ tabs: tabs(), properties: { SPREADSHEET_ID: value } });
    assert.equal(backend.get('getBootstrap').ok, true);
    assert.deepEqual(backend.opened, ['abc-123_XYZ']);
  }
});

test('a missing SPREADSHEET_ID and a spreadsheet that cannot be opened are told apart', () => {
  const missing = loadBackend({ tabs: tabs(), properties: {} });
  assert.equal(missing.get('getBootstrap').errors[0].code, 'missing_spreadsheet_id');
  assert.deepEqual(missing.opened, [], 'nothing is opened without the property');

  const unreadable = loadBackend({ tabs: tabs(), unreadable: true }).get('getBootstrap');
  assert.equal(unreadable.ok, false);
  assert.equal(unreadable.data, null);
  assert.equal(unreadable.errors[0].code, 'spreadsheet_unreadable');
});

test('authorize, the function run once from the editor, answers the spreadsheet\'s name or what is wrong', () => {
  assert.equal(loadBackend({ tabs: tabs() }).run('authorize()'), 'In memory');
  assert.match(loadBackend({ tabs: tabs(), properties: {} }).run('authorize()'), /SPREADSHEET_ID/);
});
