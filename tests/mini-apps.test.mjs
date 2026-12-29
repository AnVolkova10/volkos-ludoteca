import assert from 'node:assert/strict';
import { test } from 'node:test';
import { miniAppOf } from '../src/domain/miniApps.ts';

test('a game is found by the name on its box, however it is typed', () => {
  assert.deepEqual(miniAppOf('BLEFF'), { route: '/bleff', kind: 'play' });
  assert.deepEqual(miniAppOf(' munchkin '), { route: '/anotador/munchkin', kind: 'score' });
  assert.deepEqual(miniAppOf('La Campaña del Peón'), { route: '/peon', kind: 'play' });
  assert.equal(miniAppOf('WINGSPAN'), null);
});
