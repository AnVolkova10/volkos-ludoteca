import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyGameChanges, changedOnly, enqueue, overlay, parseNumber, retriesAlone, sameValue, stepNumber, withGame } from '../src/domain/edits.ts';

// Editing on the device: a change shows at once, is sent behind, and survives a fresh read until it is confirmed.

const game = (id, values = {}) => ({ id, name: `Game ${id}`, emoji: '🎲', addedAt: '', updatedAt: 'then', active: true, relatedChecked: true, values: { score: 7, light: false, gameType: ['Party'], heldBy: '', ...values } });
const related = (id, status = 'Neutral') => ({ id, gameId: 1, category: 'Expansions', name: `Rel ${id}`, year: null, status, note: '', link: '', order: id });
const collection = () => ({ fields: [], options: [], games: [game(1), game(2)], related: [related(1), related(2)] });

test('a change applies to a field or to the game itself, and leaves the original alone', () => {
  const original = game(1);
  const next = applyGameChanges(original, { score: 9, name: 'New', active: false, gameType: ['Party', 'Puzzle'] });
  assert.equal(next.values.score, 9);
  assert.equal(next.name, 'New');
  assert.equal(next.active, false);
  assert.deepEqual(next.values.gameType, ['Party', 'Puzzle']);
  assert.equal(original.values.score, 7);
  assert.equal(original.name, 'Game 1');
});

test('only what differs is sent: lists compare by content, and empty is not zero', () => {
  assert.deepEqual(changedOnly(game(1), { score: 7, light: true, gameType: ['Party'], name: 'Game 1', heldBy: 'Lu' }), { light: true, heldBy: 'Lu' });
  assert.deepEqual(changedOnly(game(1, { score: null }), { score: 0 }), { score: 0 });
  assert.deepEqual(changedOnly(game(1, { score: 0 }), { score: null }), { score: null });
  assert.equal(sameValue(['a', 'b'], ['b', 'a']), false, 'the order of a list is part of it');
});

test('unsent changes lie over what the backend answered, in order, and a fresh read does not undo them', () => {
  let saves = enqueue([], 'game', 1, { score: 9 }, 1);
  saves = enqueue(saves, 'related', 2, { status: 'Owned' }, 2);
  const shown = overlay(collection(), saves);
  assert.equal(shown.games[0].values.score, 9);
  assert.equal(shown.games[1].values.score, 7);
  assert.equal(shown.related[1].status, 'Owned');
  // The backend answers again, still with the old values: what is shown keeps the changes.
  const fresh = { ...collection(), games: [game(1, { score: 7, heldBy: 'from the sheet' }), game(2)] };
  const again = overlay(fresh, saves);
  assert.equal(again.games[0].values.score, 9);
  assert.equal(again.games[0].values.heldBy, 'from the sheet', 'what was not edited comes from the backend');
  assert.equal(overlay(fresh, []), fresh, 'with nothing pending, it is the backend\'s answer itself');
});

test('taps on the same thing become one save, unless it already left', () => {
  let saves = enqueue([], 'game', 1, { score: 8 }, 1);
  saves = enqueue(saves, 'game', 1, { score: 9, light: true }, 2);
  assert.equal(saves.length, 1);
  assert.deepEqual(saves[0].changes, { score: 9, light: true });
  assert.equal(saves[0].key, 1);

  const sending = [{ ...saves[0], state: 'sending' }];
  const after = enqueue(sending, 'game', 1, { score: 10 }, 3);
  assert.equal(after.length, 2, 'a save on its way is not touched');
  assert.deepEqual(after[1], { key: 3, kind: 'game', id: 1, changes: { score: 10 }, state: 'waiting' });

  const other = enqueue(saves, 'game', 2, { score: 1 }, 4);
  assert.equal(other.length, 2, 'another game is another save');
  assert.equal(enqueue(other, 'game', 1, { score: 2 }, 5).length, 3, 'order is kept: it does not jump back into the first one');
});

test('a failed save keeps taking the changes made after it, and stays failed until retried', () => {
  const failed = [{ key: 1, kind: 'game', id: 1, changes: { score: 99 }, state: 'failed', code: 'invalid_value', message: 'no' }];
  const next = enqueue(failed, 'game', 1, { score: 9 }, 2);
  assert.equal(next.length, 1);
  assert.equal(next[0].state, 'failed');
  assert.deepEqual(next[0].changes, { score: 9 });
});

test('a save that got no answer is sent once more by itself; one the backend refused is not', () => {
  for (const code of ['request_timeout', 'network_error', 'http_error', 'busy']) {
    assert.equal(retriesAlone(code, 1), true, code);
    assert.equal(retriesAlone(code, 2), false, `${code}: only once`);
  }
  for (const code of ['invalid_value', 'unknown_field', 'game_not_found', 'unauthorized', 'writes_closed', undefined]) assert.equal(retriesAlone(code, 1), false, String(code));
});

test('a confirmed game replaces the one the collection had', () => {
  const next = withGame(collection(), { ...game(2, { score: 10 }), updatedAt: 'now' });
  assert.equal(next.games[1].values.score, 10);
  assert.equal(next.games[1].updatedAt, 'now');
  assert.equal(next.games[0].updatedAt, 'then');
});

test('a typed number: empty is not loaded, a comma is a decimal, text is nothing', () => {
  assert.equal(parseNumber(''), null);
  assert.equal(parseNumber('  '), null);
  assert.equal(parseNumber('0'), 0);
  assert.equal(parseNumber('2,5'), 2.5);
  assert.equal(parseNumber('abc'), undefined);
});

test('stepping a number stays inside its limits and on its steps', () => {
  const complexity = { min: 1, max: 5, step: 0.5 };
  assert.equal(stepNumber(null, 1, complexity), 1, 'from empty, the first step is the minimum');
  assert.equal(stepNumber(2, 1, complexity), 2.5);
  assert.equal(stepNumber(5, 1, complexity), 5);
  assert.equal(stepNumber(1, -1, complexity), 1);
  assert.equal(stepNumber(12, 1, { min: 0, max: null, step: 5 }), 15, 'a value off the steps lands on the next one');
  assert.equal(stepNumber(12, -1, { min: 0, max: null, step: 5 }), 10);
  assert.equal(stepNumber(1.5, 1, complexity), 2);
  assert.equal(stepNumber(1.5, -1, complexity), 1);
  assert.equal(stepNumber(2020, -1, { min: null, max: null, step: 1 }), 2019);
  assert.equal(stepNumber(null, 1, { min: null, max: null, step: null }), 0);
});

test('the keyboard: how much of the bottom it covers, and when it is something else', async () => {
  const { keyboardInset } = await import('../src/app/keyboard.ts');
  assert.equal(keyboardInset(844, { height: 844, offsetTop: 0, scale: 1 }), 0, 'no keyboard');
  assert.equal(keyboardInset(844, { height: 508, offsetTop: 0, scale: 1 }), 336, 'the keyboard lies over the page (iPhone)');
  assert.equal(keyboardInset(844, { height: 508, offsetTop: 120, scale: 1 }), 216, 'the page was pushed up to show the field');
  assert.equal(keyboardInset(508, { height: 508, offsetTop: 0, scale: 1 }), 0, 'the page itself shrank (Android): nothing to add');
  assert.equal(keyboardInset(844, { height: 790, offsetTop: 0, scale: 1 }), 0, 'the browser bars sliding are not a keyboard');
  assert.equal(keyboardInset(844, { height: 422, offsetTop: 0, scale: 2 }), 0, 'zoomed in with two fingers');
});

test('the layout of the 3D library is one save: the newest takes the place of the one waiting, and the games are untouched', async () => {
  const { sameLayout } = await import('../src/domain/space.ts');
  const first = { inner: 1700, shelves: 3, spots: { 1: [40, 18, 0] } };
  const second = { inner: 1700, shelves: 3, spots: { 1: [900, 18, 1], 2: [10, 18, 0] } };
  let saves = enqueue([], 'layout', 0, first, 1);
  saves = enqueue(saves, 'layout', 0, second, 2);
  assert.equal(saves.length, 1);
  assert.deepEqual(saves[0].changes, second, 'the whole new layout, not a mix of both');
  const before = collection();
  const shown = overlay(before, saves);
  assert.deepEqual(shown.layout, second);
  assert.equal(shown.games, before.games, 'the very same list of games: the 3D library is not rebuilt');
  const sending = [{ ...saves[0], state: 'sending' }];
  assert.equal(enqueue(sending, 'layout', 0, first, 3).length, 2, 'one on its way is not touched');

  assert.equal(sameLayout(first, JSON.parse(JSON.stringify(first))), true);
  assert.equal(sameLayout(first, second), false);
  assert.equal(sameLayout(first, { ...first, shelves: 4 }), false);
  assert.equal(sameLayout(null, undefined), true);
  assert.equal(sameLayout(null, first), false);
});
