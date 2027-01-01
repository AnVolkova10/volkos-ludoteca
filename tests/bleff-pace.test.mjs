import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadBackend } from './backend/harness.mjs';
import { asHandedIn, sameText } from '../src/bleff/text.ts';
import { POLL_MS, pollWait } from '../src/live/pace.ts';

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
  assert.equal(sameText('un pájaro.', 'Un pájaro'), true, 'nor its first capital or its last full stop');
});

test('a definition is kept the same way by the phone and by the backend: a capital first, no full stop at the end', () => {
  const server = loadBackend({ properties: { SPREADSHEET_ID: 'x' } });
  const cases = {
    'pájaro de las sierras.': 'Pájaro de las sierras',
    '  árbol   que da\nsombra ...  ': 'Árbol que da sombra',
    '¿quién sabe?': '¿Quién sabe?',
    '«dícese» del que miente…': '«Dícese» del que miente',
    'Sr. Pérez, médico. Vive lejos.': 'Sr. Pérez, médico. Vive lejos',
    '12 monos': '12 monos',
    '...': '',
    'ñandú': 'Ñandú',
  };
  for (const [typed, kept] of Object.entries(cases)) {
    assert.equal(asHandedIn(typed), kept, typed);
    assert.equal(server.run('bleffSentence')(typed, 280), kept, `the backend, for: ${typed}`);
  }
});
