import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GEAR_LIMIT, LEVEL_RULES, afterDeath, hasWon, isCounter, newCounter, startedOver, strengthOf, withGear, withLevel, withOtherGender } from '../src/domain/levels.ts';

test('a new counter starts at the first level, with no gear', () => {
  assert.deepEqual(newCounter(), { level: 1, gear: 0, gender: 'female' });
  assert.deepEqual(newCounter('male'), { level: 1, gear: 0, gender: 'male' });
  assert.equal(strengthOf(newCounter()), 1);
});

test('the strength is the level and the gear, added up', () => {
  assert.equal(strengthOf({ level: 7, gear: 10, gender: 'female' }), 17);
  assert.equal(strengthOf(withGear(withLevel(newCounter(), 3), 5)), 9);
});

test('the level stays between the first one and the one that wins', () => {
  assert.equal(withLevel(newCounter(), -1).level, LEVEL_RULES.startLevel, 'nothing takes a player below the first level');
  assert.equal(withLevel({ level: 10, gear: 0, gender: 'male' }, 1).level, LEVEL_RULES.winLevel);
  assert.equal(withLevel({ level: 4, gear: 2, gender: 'male' }, 1).level, 5);
  assert.equal(withLevel({ level: 4, gear: 2, gender: 'male' }, -1).level, 3);
  assert.equal(withLevel({ level: 4, gear: 2, gender: 'male' }, 1).gear, 2, 'the gear is left alone');
});

test('the gear is never below zero, and a stray finger cannot run it away', () => {
  assert.equal(withGear(newCounter(), -1).gear, 0);
  assert.equal(withGear({ level: 3, gear: GEAR_LIMIT, gender: 'female' }, 1).gear, GEAR_LIMIT);
  assert.equal(withGear({ level: 3, gear: 4, gender: 'female' }, 3).gear, 7);
});

test('reaching the last level wins', () => {
  assert.equal(hasWon({ level: 9, gear: 30, gender: 'female' }), false, 'the gear does not win the game');
  assert.equal(hasWon({ level: 10, gear: 0, gender: 'female' }), true);
});

test('dying takes the gear and leaves the level and the gender', () => {
  assert.deepEqual(afterDeath({ level: 7, gear: 10, gender: 'male' }), { level: 7, gear: 0, gender: 'male' });
});

test('the gender changes with one touch, and back with another', () => {
  const counter = { level: 5, gear: 3, gender: 'female' };
  assert.deepEqual(withOtherGender(counter), { level: 5, gear: 3, gender: 'male' });
  assert.deepEqual(withOtherGender(withOtherGender(counter)), counter);
});

test('a new game goes back to the start as the same gender', () => {
  assert.deepEqual(startedOver({ level: 9, gear: 14, gender: 'male' }), { level: 1, gear: 0, gender: 'male' });
});

test('only a whole counter is taken from the device', () => {
  assert.equal(isCounter({ level: 7, gear: 10, gender: 'female' }), true);
  assert.equal(isCounter({ level: 0, gear: 10, gender: 'female' }), false);
  assert.equal(isCounter({ level: 11, gear: 0, gender: 'female' }), false);
  assert.equal(isCounter({ level: 7, gear: -1, gender: 'female' }), false);
  assert.equal(isCounter({ level: 7.5, gear: 1, gender: 'female' }), false);
  assert.equal(isCounter({ level: 7, gear: 1, gender: 'other' }), false);
  assert.equal(isCounter({ level: '7', gear: 1, gender: 'male' }), false);
  assert.equal(isCounter(null), false);
  assert.equal(isCounter('7'), false);
});
