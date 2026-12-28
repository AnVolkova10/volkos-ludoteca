import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PAWN_RULES, directions, isPawnLevel, isPawnState, jumpPawn, jumps, leavePawn, rollPawn, runPawn, startPawn, styleOf, wayOf } from '../src/domain/pawn.ts';

// The rules of the pawn's solo game (src/domain/pawn.ts). The boards here are made up for the tests: a sheet of the
// real game is data kept out of git.

const UP = { dr: -1, dc: 0 };
const DOWN = { dr: 1, dc: 0 };
const LEFT = { dr: 0, dc: -1 };
const RIGHT = { dr: 0, dc: 1 };
const UP_LEFT = { dr: -1, dc: -1 };
const UP_RIGHT = { dr: -1, dc: 1 };
const DOWN_LEFT = { dr: 1, dc: -1 };

const board = (things = [], start = { row: 6, col: 4 }, extra = {}) =>
  ({ id: 'test', name: 'Test', size: 8, hearts: 10, coins: 20, start, things, ...extra });
/** Dice that come up as told, in order. */
const dice = (...faces) => () => faces.shift() ?? 1;
const none = dice();
const has = (list, d) => list.some(one => one.dr === d.dr && one.dc === d.dc);
const at = (state, row, col) => assert.deepEqual(state.at, { row, col });

test('the die says how the pawn moves: odd, straight; 4 and 6, diagonal; 2, as a knight', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(styleOf), ['straight', 'knight', 'straight', 'diagonal', 'straight', 'diagonal']);
});

test('a sheet starts with what it says, on its starting square, which counts as used', () => {
  const state = startPawn(board());
  assert.equal(state.hearts, 10);
  assert.equal(state.coins, 20);
  at(state, 6, 4);
  assert.deepEqual(state.used, ['6,4']);
  assert.equal(state.status, 'playing');
});

test('the die is also the distance, and everything on the way is gathered', () => {
  const level = board([{ kind: 'coin', row: 5, col: 4 }, { kind: 'heart', row: 4, col: 4, amount: 2 }, { kind: 'virus', row: 3, col: 4 }]);
  const state = runPawn(rollPawn(startPawn(level), 3), UP, none);
  at(state, 3, 4);
  assert.equal(state.coins, 21);
  assert.equal(state.hearts, 11, 'two from the heart, one lost to the virus');
  assert.equal(state.turns, 1);
  assert.equal(state.move, null, 'the turn is over');
  assert.deepEqual(state.trail, [{ row: 5, col: 4 }, { row: 4, col: 4 }, { row: 3, col: 4 }]);
});

test('a thing is dealt with once: going over it again does nothing more', () => {
  const level = board([{ kind: 'coin', row: 5, col: 4 }]);
  const up = runPawn(rollPawn(startPawn(level), 1), UP, none);
  const back = runPawn(rollPawn(up, 1), DOWN, none);
  const again = runPawn(rollPawn(back, 1), UP, none);
  assert.equal(up.coins, 21);
  assert.equal(again.coins, 19, 'no second coin, and two used squares paid for');
});

test('any direction can be chosen, also one that does not fit the whole move (as the author cleared up)', () => {
  assert.equal(PAWN_RULES.mustCompleteWhenPossible, false);
  const open = directions(rollPawn(startPawn(board()), 4));
  // From (6,4) only up-left fits four diagonal steps; the other three still can be taken.
  assert.equal(open.length, 4);
});

test('at an edge the run turns: the player chooses where, keeping the kind of move, and not back', () => {
  const rolled = rollPawn(startPawn(board()), 4);
  const stopped = runPawn(rolled, DOWN_LEFT, none);
  at(stopped, 7, 3);
  assert.equal(stopped.move.left, 3, 'three steps are still owed');
  const turns = directions(stopped);
  assert.ok(has(turns, UP_LEFT), 'another diagonal');
  assert.ok(!has(turns, UP_RIGHT), 'not back the way it came');
  assert.ok(!has(turns, UP), 'not a straight line: the kind of move is kept');
  const done = runPawn(stopped, UP_LEFT, none);
  at(done, 4, 0);
  assert.equal(done.move, null);
});

test('in a corner, on a diagonal, the only way is back, and it is paid for', () => {
  const state = runPawn(rollPawn(startPawn(board([], { row: 1, col: 1 })), 4), UP_LEFT, none);
  at(state, 0, 0);
  const turns = directions(state);
  assert.equal(turns.length, 1);
  const back = runPawn(state, turns[0], none);
  at(back, 3, 3);
  assert.equal(back.revisits, 1, 'the square it started from');
  assert.equal(back.coins, 19);
});

test('a 2 is one knight move: what it flies over is skipped, and where it lands counts', () => {
  const level = board([{ kind: 'virus', row: 5, col: 4 }, { kind: 'coin', row: 4, col: 3 }]);
  const rolled = rollPawn(startPawn(level), 2);
  assert.equal(PAWN_RULES.knightJumps, 1);
  assert.ok(jumps(rolled).some(cell => cell.row === 4 && cell.col === 3));
  const landed = jumpPawn(rolled, { row: 4, col: 3 }, none);
  at(landed, 4, 3);
  assert.equal(landed.hearts, 10, 'the virus it flew over is skipped');
  assert.ok(!landed.used.includes('5,4'), 'and that square is not used');
  assert.equal(landed.coins, 21, 'the coin it landed on is taken');
  assert.ok(landed.used.includes('4,3'));
  assert.equal(landed.move, null);
  assert.equal(landed.turns, 1);
});

test('a knight goes over used squares for free, and pays only if it ends on one', () => {
  const start = startPawn(board());
  const away = jumpPawn(rollPawn(start, 2), { row: 4, col: 3 }, none);
  const home = jumpPawn(rollPawn(away, 2), { row: 6, col: 4 }, none);
  at(home, 6, 4);
  assert.equal(home.revisits, 1, 'it ended on its starting square');
  assert.equal(home.coins, 19);
});

test('stepping again on used squares costs a coin three times, a heart twice, and then the way is closed', () => {
  let state = startPawn(board([], { row: 0, col: 0 }));
  const walk = d => { state = runPawn(rollPawn(state, 1), d, none); };
  walk(RIGHT);
  for (const d of [LEFT, RIGHT, LEFT]) walk(d);
  assert.equal(state.coins, 17, 'three coins');
  assert.equal(state.hearts, 10);
  walk(RIGHT);
  walk(LEFT);
  assert.equal(state.hearts, 8, 'then two hearts');
  assert.equal(state.revisits, 5);
  const rolled = rollPawn(state, 1);
  assert.ok(!has(directions(rolled), RIGHT), 'a sixth time is not offered');
  assert.ok(has(directions(rolled), DOWN));
});

// The same corner for the next three: the pawn has gone round a square of the first row and stands two to its left,
// so that running right crosses the square in between and then its own starting square, already used.
const roundTheBlock = (things, coins) => {
  let state = startPawn(board(things, { row: 0, col: 4 }, { coins }));
  for (const d of [DOWN, LEFT, LEFT, UP]) state = runPawn(rollPawn(state, 1), d, none);
  at(state, 0, 2);
  return state;
};

test('a coin picked up on the way pays for the used square after it', () => {
  const state = roundTheBlock([{ kind: 'coin', row: 0, col: 3 }], 0);
  const rolled = rollPawn(state, 3);
  assert.ok(has(directions(rolled), RIGHT), 'the way is offered: the coin is met before the used square');
  const ran = runPawn(rolled, RIGHT, none);
  at(ran, 0, 5);
  assert.equal(ran.coins, 0, 'one coin in, one coin out');
  assert.equal(ran.revisits, 1);
  assert.equal(ran.hearts, 10);
});

test('the way a run would take is known before the dice: as far as the die goes, or to the edge', () => {
  const rolled = rollPawn(startPawn(board()), 3);
  assert.deepEqual(wayOf(rolled, UP), [{ row: 5, col: 4 }, { row: 4, col: 4 }, { row: 3, col: 4 }]);
  assert.deepEqual(wayOf(rolled, DOWN), [{ row: 7, col: 4 }], 'the edge stops it');
  assert.deepEqual(wayOf(rollPawn(startPawn(board()), 2), UP), [], 'a knight has no way to run');
});

test('a coin that is sure to go on the way closes it: a rival met without a sword takes the last one', () => {
  const state = roundTheBlock([{ kind: 'enemy', row: 0, col: 3 }], 1);
  assert.ok(!has(directions(rollPawn(state, 3)), RIGHT));
});

test('a battle lost on the way leaves nothing to pay with: the pawn stops short and is not charged a heart', () => {
  const state = roundTheBlock([{ kind: 'sword', row: 1, col: 3 }, { kind: 'enemy', row: 0, col: 3 }], 1);
  assert.ok(state.hasSword);
  const rolled = rollPawn(state, 3);
  assert.ok(has(directions(rolled), RIGHT), 'the way is offered: the battle may be won');
  const ran = runPawn(rolled, RIGHT, dice(1, 6));
  at(ran, 0, 3);
  assert.equal(ran.coins, 0, 'the battle took the coin');
  assert.equal(ran.hearts, 8, 'and two hearts, and nothing more');
  assert.equal(ran.revisits, 0);
  assert.equal(ran.move, null, 'the move ends there');
  assert.equal(ran.turns, state.turns + 1);
  assert.deepEqual(ran.events.at(-1), { type: 'closed', cell: { row: 0, col: 4 } });
});

test('without a coin to pay, a used square closes the way', () => {
  let state = startPawn(board([], { row: 0, col: 0 }, { coins: 0 }));
  state = runPawn(rollPawn(state, 1), RIGHT, none);
  assert.ok(!has(directions(rollPawn(state, 1)), LEFT));
});

test('the caged piece: free with the key, 8 coins without it, and shut with neither', () => {
  const cage = { kind: 'cage', row: 5, col: 4 };
  const withKey = runPawn(rollPawn(startPawn(board([{ kind: 'key', row: 6, col: 3 }, cage])), 1), LEFT, none);
  assert.equal(withKey.hasKey, true);
  const paying = runPawn(rollPawn(startPawn(board([cage])), 1), UP, none);
  assert.equal(paying.freed, true);
  assert.equal(paying.coins, 12);
  const poor = runPawn(rollPawn(startPawn(board([cage], undefined, { coins: 7 })), 1), UP, none);
  assert.equal(poor.freed, false);
  assert.equal(poor.coins, 7);
  assert.ok(!poor.taken.includes('5,4'), 'it can be come back to');
});

test('the key frees the caged piece at no cost', () => {
  const level = board([{ kind: 'key', row: 5, col: 4 }, { kind: 'cage', row: 4, col: 4 }]);
  const state = runPawn(rollPawn(startPawn(level), 3), UP, none);
  assert.equal(state.freed, true);
  assert.equal(state.coins, 20);
});

test('the chest: with the key a die gives its coins; without it the chance is lost', () => {
  const chest = { kind: 'chest', row: 5, col: 4 };
  const shut = runPawn(rollPawn(startPawn(board([chest])), 1), UP, dice(6));
  assert.equal(shut.coins, 20);
  assert.ok(shut.taken.includes('5,4'), 'no second chance');
  const level = board([{ kind: 'key', row: 5, col: 4 }, { kind: 'chest', row: 4, col: 4 }]);
  const opened = runPawn(rollPawn(startPawn(level), 3), UP, dice(5));
  assert.equal(opened.coins, 25);
});

test('a rival: with the sword two dice decide; without it a heart and a coin are lost', () => {
  const sword = { kind: 'sword', row: 5, col: 4 };
  const enemy = { kind: 'enemy', row: 4, col: 4 };
  const won = runPawn(rollPawn(startPawn(board([sword, enemy])), 3), UP, dice(5, 2));
  assert.deepEqual([won.hearts, won.coins], [12, 22]);
  const lost = runPawn(rollPawn(startPawn(board([sword, enemy])), 3), UP, dice(3, 3));
  assert.deepEqual([lost.hearts, lost.coins], [8, 18], 'a tie is not a win');
  const unarmed = runPawn(rollPawn(startPawn(board([enemy])), 3), UP, none);
  assert.deepEqual([unarmed.hearts, unarmed.coins], [9, 19]);
});

test('coins never go below zero', () => {
  const state = runPawn(rollPawn(startPawn(board([{ kind: 'enemy', row: 5, col: 4 }], undefined, { coins: 0 })), 1), UP, none);
  assert.equal(state.coins, 0);
});

test('the way out is shut until the piece is freed: the run stops before it and has to turn', () => {
  const level = board([{ kind: 'exit', row: 4, col: 4 }]);
  const state = runPawn(rollPawn(startPawn(level), 3), UP, none);
  at(state, 5, 4);
  assert.equal(state.move.left, 2);
  assert.ok(has(directions(state), LEFT));
  assert.ok(!has(directions(state), UP));
});

test('with the piece freed, going by the way out or beside it lets the sheet end (as the author cleared up)', () => {
  const level = board([{ kind: 'cage', row: 5, col: 4 }, { kind: 'exit', row: 3, col: 5 }]);
  const state = runPawn(rollPawn(startPawn(level), 5), UP, none);
  at(state, 1, 4);
  assert.equal(state.freed, true);
  assert.equal(state.canLeave, true, 'it went past the square beside the way out');
  const ended = leavePawn(state);
  assert.equal(ended.status, 'won');
});

test('the sheet cannot be ended before the piece is free, nor in the middle of a move', () => {
  const state = runPawn(rollPawn(startPawn(board([{ kind: 'exit', row: 4, col: 5 }])), 1), UP, none);
  assert.equal(state.canLeave, false);
  assert.equal(leavePawn(state).status, 'playing');
});

test('out of hearts the sheet is lost, right where it happens', () => {
  const level = board([{ kind: 'virus', row: 5, col: 4 }, { kind: 'coin', row: 4, col: 4 }], undefined, { hearts: 1 });
  const state = runPawn(rollPawn(startPawn(level), 3), UP, none);
  assert.equal(state.status, 'lost');
  assert.equal(state.lostBy, 'hearts');
  at(state, 5, 4);
  assert.equal(state.coins, 20, 'the coin beyond was never reached');
});

test('with nowhere to go for the die that came up, the sheet is lost', () => {
  // A board of one square: no move fits.
  const state = rollPawn(startPawn({ id: 't', name: 'T', size: 1, hearts: 3, coins: 0, start: { row: 0, col: 0 }, things: [] }), 5);
  assert.equal(state.status, 'lost');
  assert.equal(state.lostBy, 'stuck');
});

test('a choice that is not on offer changes nothing', () => {
  const rolled = rollPawn(startPawn(board()), 3);
  assert.equal(runPawn(rolled, UP_LEFT, none), rolled, 'a diagonal on a straight die');
  assert.equal(jumpPawn(rolled, { row: 4, col: 3 }, none), rolled, 'a jump on a straight die');
  assert.equal(rollPawn(rolled, 6), rolled, 'a second die in the same turn');
});

test('what is kept on a device is told apart from anything else', () => {
  assert.equal(isPawnState(startPawn(board())), true);
  assert.equal(isPawnState({ hearts: 3 }), false);
  assert.equal(isPawnLevel(board()), true);
  assert.equal(isPawnLevel({ id: 'x' }), false);
});
