import assert from 'node:assert/strict';
import { test } from 'node:test';
import { choiceFor, lightOf } from '../src/domain/light.ts';
import { ZODIAC, drawn, signOf } from '../src/domain/zodiac.ts';

// The constellation of the day, beside the app's name, and day or night.

const on = (month, day, year = 2027) => signOf(new Date(year, month - 1, day)).es;

test('the constellation is the one of the day: each of the twelve from its first day to its last', () => {
  assert.equal(ZODIAC.length, 12);
  for (const sign of ZODIAC) {
    assert.equal(on(sign.from[0], sign.from[1]), sign.es, `${sign.es} starts on its first day`);
    assert.equal(on(sign.to[0], sign.to[1]), sign.es, `${sign.es} still is on its last day`);
  }
  // Capricorn goes over the new year.
  assert.equal(on(12, 21), 'Sagitario');
  assert.equal(on(12, 22), 'Capricornio');
  assert.equal(on(12, 31), 'Capricornio');
  assert.equal(on(1, 1), 'Capricornio');
  assert.equal(on(1, 2), 'Capricornio', 'the day Ángela asked for it');
  assert.equal(on(1, 19), 'Capricornio');
  assert.equal(on(1, 20), 'Acuario');
  assert.equal(on(2, 29, 2028), 'Piscis', 'a leap day has a sign too');
  assert.equal(on(3, 20), 'Piscis');
  assert.equal(on(3, 21), 'Aries');
  // Every day of a year has exactly one.
  for (let day = 0; day < 366; day += 1) {
    const date = new Date(2028, 0, 1 + day);
    const found = ZODIAC.filter(sign => signOf(date) === sign);
    assert.equal(found.length, 1, date.toDateString());
  }
});

test('a constellation is drawn inside its picture, in one piece, with one star marked as the brightest', () => {
  for (const sign of ZODIAC) {
    const figure = drawn(sign, 92, 66);
    const points = [...figure.lines.flat(), ...figure.stars.map(star => [star.x, star.y])];
    assert.ok(points.every(([x, y]) => x >= 0 && x <= 92 && y >= 0 && y <= 66), `${sign.es} is inside its picture`);
    assert.ok(figure.stars.filter(star => star.brightest).length >= 1, `${sign.es} has its brightest star`);
    // No line jumps across the whole picture because of where the map is cut (Virgo, Pisces).
    const xs = figure.stars.map(star => star.x);
    assert.ok(Math.max(...xs) - Math.min(...xs) <= 92, sign.es);
    // Every end of a line is on a star of the figure.
    const stars = new Set(figure.stars.map(star => `${star.x},${star.y}`));
    assert.ok(figure.lines.flat().every(([x, y]) => stars.has(`${x},${y}`)), `${sign.es}: its lines join its stars`);
  }
  // Virgo and Pisces cross the edge of the map of the sky: they are as wide as the rest, not a line across it.
  for (const id of ['Vir', 'Psc']) {
    const figure = drawn(ZODIAC.find(sign => sign.id === id), 150, 104);
    const ys = figure.stars.map(star => star.y);
    assert.ok(Math.max(...ys) - Math.min(...ys) > 30, `${id} is not squeezed flat`);
  }
});

test('day or night follows the device until it is chosen, and choosing what the device says gives it back', () => {
  assert.equal(lightOf('auto', 'day'), 'day');
  assert.equal(lightOf('auto', 'night'), 'night');
  assert.equal(lightOf('night', 'day'), 'night', 'chosen, it is what was chosen');
  assert.equal(lightOf('day', 'night'), 'day');
  assert.equal(choiceFor('night', 'day'), 'night');
  assert.equal(choiceFor('day', 'night'), 'day');
  assert.equal(choiceFor('day', 'day'), 'auto', 'asking for what the device says already is following the device again');
  assert.equal(choiceFor('night', 'night'), 'auto');
});
