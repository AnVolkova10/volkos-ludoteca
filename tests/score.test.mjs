import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SCORED_GAMES, TORITO_ANIMALS, toritoHolder, closersOf, closes, emptyHand, emptySheet, flip7Points, isOver, isSheet, leaders, scarecrowsOf, scares, toggleNumber, toritoAnimal, toritoRound, totals, withRound, withoutLastRound } from '../src/domain/score.ts';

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

test('TORITO: only whoever takes the bull scores, the value of their animal, and it is played to 300', () => {
  assert.deepEqual(TORITO_ANIMALS.map(animal => animal.points), [100, 90, 80, 70, 60, 50]);
  assert.deepEqual(toritoRound(4, 2, 90), [0, 0, 90, 0]);
  assert.equal(toritoAnimal(60).key, 'cat');
  assert.equal(toritoAnimal(55), null);
  assert.deepEqual([SCORED_GAMES.torito.target, SCORED_GAMES.torito.freeTarget], [300, true]);
  let sheet = emptySheet(300);
  sheet = { ...sheet, players: ['A', 'B', 'C'] };
  for (const [winner, points, scarecrow] of [[0, 100, 2], [1, 90, null], [0, 80, 1], [2, 70, 0], [0, 100, 1]]) sheet = withRound(sheet, toritoRound(3, winner, points), winner, scarecrow);
  assert.deepEqual(totals(sheet), [280, 90, 70]);
  assert.equal(isOver(sheet), false);
  sheet = withRound(sheet, toritoRound(3, 0, 50), 0, null);
  assert.deepEqual([totals(sheet)[0], isOver(sheet), leaders(sheet)], [330, true, [0]]);
  assert.deepEqual(closes(sheet), [4, 1, 1], 'how many bulls each one took');
  assert.deepEqual(scares(sheet), [1, 2, 1], 'and how many scarecrows');
});

test('TORITO: the scarecrow stays with whoever was left with it, until the next round says otherwise', () => {
  let sheet = { ...emptySheet(300), players: ['A', 'B', 'C'] };
  assert.equal(toritoHolder(sheet), null, 'nobody holds it before the first round');
  sheet = withRound(sheet, toritoRound(3, 0, 100), 0, 2);
  assert.equal(toritoHolder(sheet), 2);
  // C, who holds it, takes the bull: nobody scores, and the scarecrow goes to B.
  sheet = withRound(sheet, toritoRound(3, 2, 0), 2, 1);
  assert.deepEqual([totals(sheet), toritoHolder(sheet), closes(sheet)], [[100, 0, 0], 1, [1, 0, 1]]);
  sheet = withRound(sheet, toritoRound(3, 0, 90), 0, null);
  assert.equal(toritoHolder(sheet), null, 'a round where it was not said leaves it unknown');
  assert.equal(toritoHolder(withoutLastRound(sheet)), 1, 'and taking that round back brings it back');
});

test('who closed each round and who took the scarecrow are kept beside the points, and go with the round when it is taken back', () => {
  let sheet = { players: ['A', 'B', 'C'], target: 200, rounds: [[10, 20, 30]] };
  assert.deepEqual([closersOf(sheet), scarecrowsOf(sheet)], [[null], [null]], 'a sheet kept before this was noted has nobody');
  sheet = withRound(sheet, [100, 0, 0], 0, 2);
  sheet = withRound(sheet, [0, 90, 0], 1);
  assert.deepEqual([closersOf(sheet), scarecrowsOf(sheet)], [[null, 0, 1], [null, 2, null]]);
  assert.equal(isSheet(sheet), true);
  sheet = withoutLastRound(sheet);
  assert.deepEqual([sheet.rounds.length, closersOf(sheet), scarecrowsOf(sheet)], [2, [null, 0], [null, 2]]);
  assert.equal(isSheet({ ...sheet, closers: [null, 7] }), false, 'a closer who is not at the table is not a sheet');
  assert.equal(isSheet({ ...sheet, scarecrows: [null, -1] }), false);
});

test('what is kept on the device is a sheet, or it is not used', () => {
  assert.equal(isSheet(emptySheet(200)), true);
  assert.equal(isSheet({ players: ['A', 'B'], target: null, rounds: [[1, 2]] }), true);
  assert.equal(isSheet({ players: ['A', 'B'], target: null, rounds: [[1]] }), false);
  assert.equal(isSheet({ players: ['A'], target: 'x', rounds: [] }), false);
  assert.equal(isSheet(null), false);
});
