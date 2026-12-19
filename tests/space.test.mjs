import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrange, buildRoom, colourOf, extent, inkOn, overlaps, sizeOf, THINNEST } from '../src/domain/space.ts';

// The 3D library as numbers: the size of each box and where everything stands, in whole millimetres.

const game = (id, values = {}) => ({ id, name: `Game ${id}`, emoji: '🎲', addedAt: '', updatedAt: '', active: true, relatedChecked: true, values: { format: ['Cards'], ...values } });
// A collection shaped like the real one: a few big boxes, many small ones, and loose cards.
const SIZES = [[295, 295, 75], [295, 295, 70], [420, 280, 70], [400, 270, 50], [360, 255, 70], [285, 200, 45], [285, 200, 45], [200, 140, 45], [200, 140, 45], [165, 120, 40], [165, 120, 40], [165, 120, 40], [135, 100, 35], [135, 100, 35], [135, 100, 35], [135, 100, 35], [110, 80, 25], [110, 80, 25], [88, 63, 1], [88, 63, 1], [297, 210, 2]];
const boxes = (times = 5) => Array.from({ length: times }, (_, round) => SIZES.map(([long, deep, thick], index) => ({ id: round * SIZES.length + index + 1, size: { long, deep, thick: Math.max(THINNEST, thick) } }))).flat();

test('the size of a box comes from its game; a card is never thinner than can be seen; a game without one gets the usual box', () => {
  assert.deepEqual(sizeOf(game(1, { boxLong: 295, boxDeep: 295, boxThick: 75 })), { long: 295, deep: 295, thick: 75 });
  assert.deepEqual(sizeOf(game(2, { boxLong: 88, boxDeep: 63, boxThick: 1 })), { long: 88, deep: 63, thick: THINNEST });
  assert.deepEqual(sizeOf(game(3)), { long: 135, deep: 100, thick: 35 }, 'only cards: a small box');
  assert.deepEqual(sizeOf(game(4, { format: ['Main Board', 'Cards'] })), { long: 295, deep: 295, thick: 75 }, 'with a board: a big box');
  assert.deepEqual(sizeOf(game(5, { format: ['Dice'], boxLong: 200 })), { long: 200, deep: 140, thick: 45 }, 'what is missing comes from the usual box');
});

test('a colour is read only when it is one, and letters on it go light or dark', () => {
  assert.equal(colourOf(game(1, { boxColor: ' #D8392B ' }), 'boxColor'), '#d8392b');
  assert.equal(colourOf(game(1, { boxColor: 'red' }), 'boxColor'), '');
  assert.equal(colourOf(game(1), 'boxAccent'), '');
  assert.equal(inkOn('#17171a'), 'light');
  assert.equal(inkOn('#f4f4f0'), 'dark');
  assert.equal(inkOn('#f1dc4a'), 'dark');
  assert.equal(inkOn('#2f6fd6'), 'light');
});

test('lying, a box shows its long side across; upright, its long side up', () => {
  const size = { long: 295, deep: 200, thick: 70 };
  assert.deepEqual(extent(size, 'lying'), { w: 295, h: 70, d: 200 });
  assert.deepEqual(extent(size, 'upright'), { w: 70, h: 295, d: 200 });
});

test('two blocks that only touch do not overlap', () => {
  const a = { x: 0, y: 0, w: 100, h: 50, d: 10 };
  assert.equal(overlaps(a, { x: 100, y: 0, w: 50, h: 50, d: 10 }), false, 'side by side');
  assert.equal(overlaps(a, { x: 0, y: 50, w: 100, h: 20, d: 10 }), false, 'one on top of the other');
  assert.equal(overlaps(a, { x: 99, y: 49, w: 50, h: 50, d: 10 }), true);
});

test('every box gets a place: inside the bookcase, on a board or on another box, and no two in the same room', () => {
  const all = boxes();
  const { room, placed } = arrange(all, 16 / 9);
  assert.equal(placed.length, all.length);
  assert.deepEqual(placed.map(box => box.id).sort((a, b) => a - b), all.map(box => box.id));
  for (const box of placed) {
    assert.ok(box.x >= room.inside.x0 && box.x + box.w <= room.inside.x1, `box ${box.id} is inside the bookcase`);
    assert.ok(!room.fixed.some(board => overlaps(box, board)), `box ${box.id} does not go through a board`);
    const under = [...room.fixed, ...placed].filter(other => other !== box && other.y + other.h === box.y && other.x < box.x + box.w && box.x < other.x + other.w);
    assert.ok(under.length > 0, `box ${box.id} rests on something`);
  }
  for (let i = 0; i < placed.length; i += 1) for (let j = i + 1; j < placed.length; j += 1) assert.ok(!overlaps(placed[i], placed[j]), `${placed[i].id} and ${placed[j].id} do not overlap`);
});

test('in a pile the longest box is at the bottom, and the big boxes are on the lowest shelf', () => {
  const { placed } = arrange(boxes(), 16 / 9);
  for (const box of placed) {
    const below = placed.find(other => other.y + other.h === box.y && other.x <= box.x && other.x + other.w >= box.x + box.w);
    if (below) assert.ok(below.w >= box.w, `under ${box.id} there is a box at least as long`);
  }
  const lowest = Math.min(...placed.map(box => box.y));
  const longest = Math.max(...placed.map(box => box.w));
  assert.ok(placed.some(box => box.w === longest && box.y === lowest), 'the longest box stands on the lowest board');
});

test('the bookcase takes the shape of the screen: wide on a computer, tall on a phone, and it always holds everything', () => {
  const all = boxes();
  const wide = arrange(all, 16 / 9).room;
  const tall = arrange(all, 9 / 19).room;
  assert.ok(wide.width / wide.height > 1.2, `wide screen: ${wide.width} × ${wide.height}`);
  assert.ok(tall.width / tall.height < wide.width / wide.height, 'a tall screen gets a narrower bookcase');
  assert.ok(tall.shelves > wide.shelves, 'and more shelves');
  assert.equal(arrange([], 16 / 9).placed.length, 0, 'an empty collection is an empty bookcase');
});

test('the table stands beside the bookcase, on its two legs, with nothing above', () => {
  const room = buildRoom(1200, 3);
  assert.ok(room.table.x0 > room.inside.x1, 'outside the bookcase');
  assert.equal(room.table.y, 360);
  assert.ok(room.fixed.some(board => board.x === room.table.x0 && board.y + board.h === room.table.y && board.w === room.table.x1 - room.table.x0), 'its top is a board');
  assert.ok(!room.fixed.some(board => board.x >= room.table.x0 && board.y >= room.table.y), 'no board over the table');
  assert.equal(room.width, room.table.x1);
});
