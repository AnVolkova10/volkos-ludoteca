import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TORITO_ANIMALS, closersOf, closes, emptyHand, emptySheet, flip7Points, isOver, isSheet, leaders, toggleNumber, toritoReady, totals, withRound, withoutLastRound } from '../src/domain/score.ts';

test('FLIP 7: the numbers add up, x2 doubles them, the + cards come after, and seven numbers give 15 more', () => {
  assert.equal(flip7Points(emptyHand()), 0);
  assert.equal(flip7Points({ numbers: [12, 11, 5], plus: [], double: false, bust: false }), 28);
  assert.equal(flip7Points({ numbers: [12, 11, 5], plus: [4, 10], double: false, bust: false }), 42);
  assert.equal(flip7Points({ numbers: [12, 11, 5], plus: [4], double: true, bust: false }), 60, 'x2 doubles the numbers, not the +4');
  assert.equal(flip7Points({ numbers: [0, 1, 2, 3, 4, 5, 6], plus: [], double: false, bust: false }), 36, '21 and the 15 of the Flip 7');
  assert.equal(flip7Points({ numbers: [6, 7, 8, 9, 10, 11, 12], plus: [2, 4, 6, 8, 10], double: true, bust: false }), 171, 'the best hand there is');
  assert.equal(flip7Points({ numbers: [12, 11], plus: [10], double: true, bust: true }), 0, 'a bust scores nothing, whatever was on the table');
  assert.equal(flip7Points({ numbers: [], plus: [6], double: true, bust: false }), 6);
});

test('FLIP 7: a hand holds each number once, and seven at most', () => {
  let hand = emptyHand();
  for (const card of [5, 3, 5, 9]) hand = toggleNumber(hand, card);
  assert.deepEqual(hand.numbers, [3, 9], 'touching a card again takes it out');
  for (const card of [0, 1, 2, 4, 6, 7, 8]) hand = toggleNumber(hand, card);
  assert.equal(hand.numbers.length, 7);
  assert.equal(toggleNumber(hand, 12).numbers.length, 7);
});

test('the totals, who is ahead, and when the game is over', () => {
  const sheet = { players: ['A', 'B', 'C'], target: 200, rounds: [] };
  assert.deepEqual(totals(sheet), [0, 0, 0]);
  assert.deepEqual(leaders(sheet), []);
  assert.equal(isOver(sheet), false);
  sheet.rounds.push([40, 0, 40], [100, 60, 100]);
  assert.deepEqual(totals(sheet), [140, 60, 140]);
  assert.deepEqual(leaders(sheet), [0, 2]);
  assert.equal(isOver(sheet), false);
  sheet.rounds.push([59, 150, 60]);
  assert.equal(isOver(sheet), true, 'someone ended a round at 200 or more');
  assert.deepEqual(leaders(sheet), [1], 'the highest total wins, not whoever got there first');
  assert.equal(isOver({ ...sheet, target: null }), false, 'without a target the table decides when it ends');
  assert.deepEqual(totals({ players: ['A', 'B'], target: null, rounds: [[10, -20], [-5, 30]] }), [5, 10], 'points can be lost');
});

test('TORITO: six animals worth 100 to 50, and a round is ready when everyone has one or the scarecrow', () => {
  assert.deepEqual(TORITO_ANIMALS.map(animal => animal.points), [100, 90, 80, 70, 60, 50]);
  assert.equal(toritoReady([100, null, 0]), false);
  assert.equal(toritoReady([100, 50, 0]), true, 'the scarecrow is a choice too: it scores nothing');
  assert.equal(toritoReady([]), false);
});

test('who closed each round is kept beside the points, and goes with the round when it is taken back', () => {
  let sheet = { players: ['A', 'B', 'C'], target: 200, rounds: [[10, 20, 30]] };
  assert.deepEqual(closersOf(sheet), [null], 'a sheet kept before this was noted has nobody');
  sheet = withRound(sheet, [100, 0, 60], 0);
  sheet = withRound(sheet, [0, 90, 50], 1);
  sheet = withRound(sheet, [100, 70, 0], 0);
  assert.deepEqual(closersOf(sheet), [null, 0, 1, 0]);
  assert.deepEqual(closes(sheet), [2, 1, 0]);
  assert.deepEqual(totals(sheet), [210, 180, 140]);
  assert.equal(isSheet(sheet), true);
  sheet = withoutLastRound(sheet);
  assert.deepEqual([sheet.rounds.length, closersOf(sheet)], [3, [null, 0, 1]]);
  assert.equal(isSheet({ ...sheet, closers: [null, 0, 7] }), false, 'a closer who is not at the table is not a sheet');
});

test('what is kept on the device is a sheet, or it is not used', () => {
  assert.equal(isSheet(emptySheet(200)), true);
  assert.equal(isSheet({ players: ['A', 'B'], target: null, rounds: [[1, 2]] }), true);
  assert.equal(isSheet({ players: ['A', 'B'], target: null, rounds: [[1]] }), false);
  assert.equal(isSheet({ players: ['A'], target: 'x', rounds: [] }), false);
  assert.equal(isSheet(null), false);
});
