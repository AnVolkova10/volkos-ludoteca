import assert from 'node:assert/strict';
import { test } from 'node:test';
import { POLL_MS, pollWait, sameText } from '../src/bleff/pace.ts';

test('a phone asks quickly while the game moves, slower when idle, and stops after an hour', () => {
  const minute = 60_000;
  assert.equal(pollWait(0), POLL_MS);
  assert.equal(pollWait(3 * minute - 1), POLL_MS);
  assert.equal(pollWait(3 * minute), 4000);
  assert.equal(pollWait(12 * minute), 15_000);
  assert.equal(pollWait(60 * minute), null);
});

test('a text is the same as the one handed in whatever its spaces and line breaks', () => {
  assert.equal(sameText('Un  pájaro\nde las sierras. ', 'Un pájaro de las sierras.'), true);
  assert.equal(sameText('Un pájaro', 'Un pajaro'), false);
});
