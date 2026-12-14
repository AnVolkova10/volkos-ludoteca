import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSeed } from '../scripts/import/build.mjs';
import { createBackend } from '../scripts/local-backend.mjs';
import { corrections, exported } from './fixtures/miniExport.mjs';

// The stand-in backend answers what the app expects from the real one: `{ ok, data, errors, meta }`.

const backend = () => createBackend(buildSeed(exported(), corrections()).seed);

test('getBootstrap brings the whole collection in one answer, read back from the sheet\'s shape', () => {
  const answer = backend().get('getBootstrap');
  assert.equal(answer.ok, true);
  assert.deepEqual(Object.keys(answer.data), ['fields', 'options', 'games', 'related']);
  assert.equal(answer.data.games.length, 3);
  assert.deepEqual(answer.errors, []);
  assert.equal(answer.meta.action, 'getBootstrap');
  assert.equal(answer.data.games[1].values.score, null, 'empty came back empty');
  assert.equal(answer.data.games[0].values.replay, 0, 'and 0 came back 0');
});

test('an action it does not know is refused, with no data', () => {
  const answer = backend().get('deleteEverything');
  assert.equal(answer.ok, false);
  assert.equal(answer.data, null);
  assert.equal(answer.errors[0].code, 'unsupported_action');
});
