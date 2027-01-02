import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrange, buildRoom, colourOf, extent, inkOn, overlaps, pinch, sizeOf, slide, standsAlone, THINNEST, withinRoom, ZOOM_MAX } from '../src/domain/space.ts';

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

// --- Moving boxes ---

const { lift, place, restore, settle, snapshot, sound, isLayout, pileOf, pileBlock, placePile, depthOf, quirk } = await import('../src/domain/space.ts');
const ROOM = buildRoom(1000, 2); // boards at y 0–18, 358–376, 716–734; inside x 18–1018; table from 1176
const box = (id, x, y, w, h, pose = 'lying') => ({ id, pose, x, y, w, h, d: 100 });
const held = (id, w, h, pose = 'lying') => ({ id, pose, w, h, d: 100 });
const at = (placed, id) => placed.find(item => item.id === id);

test('a box let go in the air comes down onto the board under it', () => {
  const result = place([], ROOM, held(1, 200, 50), 100, 300);
  assert.equal(result.ok, true);
  assert.deepEqual([result.spot.x, result.spot.y], [100, 18]);
});

test('let go over another box, it stacks on it; let go lower than its top, it pushes it aside', () => {
  const world = [box(1, 100, 18, 200, 50)];
  const stacked = place(world, ROOM, held(2, 150, 40), 120, 90);
  assert.equal(stacked.ok, true);
  assert.deepEqual([at(stacked.placed, 2).x, at(stacked.placed, 2).y], [120, 68], 'on top');
  assert.deepEqual([at(stacked.placed, 1).x, at(stacked.placed, 1).y], [100, 18], 'the one under does not move');

  const pushed = place(world, ROOM, held(2, 150, 40), 220, 18);
  assert.equal(pushed.ok, true);
  assert.equal(at(pushed.placed, 2).y, 18, 'on the board');
  assert.equal(at(pushed.placed, 1).x + 200, at(pushed.placed, 2).x, 'the other one slid left, just enough');
  assert.ok(sound(pushed.placed, ROOM));
});

test('a pushed box takes along what is piled on it, and pushes its neighbours in turn', () => {
  const world = [box(1, 300, 18, 200, 50), box(2, 320, 68, 150, 40), box(3, 520, 18, 200, 50)];
  const result = place(world, ROOM, held(9, 100, 60), 250, 18);
  assert.equal(result.ok, true);
  const [one, two, three, nine] = [1, 2, 3, 9].map(id => at(result.placed, id));
  assert.equal(nine.x + nine.w, one.x, 'box 1 moved right of the new one');
  assert.equal(two.x - one.x, 20, 'what was on it went along');
  assert.equal(two.y, 68);
  assert.equal(three.x, one.x + one.w, 'and its neighbour made room');
  assert.ok(sound(result.placed, ROOM));
});

test('where there is no room, it does not fit and nothing moves', () => {
  // A shelf full from side to side.
  const full = [box(1, 18, 18, 500, 50), box(2, 518, 18, 500, 50)];
  const result = place(full, ROOM, held(9, 100, 60), 400, 18);
  assert.equal(result.ok, false);
  assert.equal(result.placed, full, 'the world comes back as it was');
  // Too tall for the room between two boards.
  assert.equal(place([], ROOM, held(9, 60, 400, 'upright'), 300, 18).ok, false);
  // On top of a full shelf it does fit.
  assert.equal(place(full, ROOM, held(9, 100, 60), 400, 120).ok, true);
});

test('the sides of the bookcase and the legs of the table are walls: the box slides in beside them', () => {
  const inside = place([], ROOM, held(1, 200, 50), 0, 100);
  assert.equal(inside.spot.x, 18, 'not through the side board');
  const onTable = place([], ROOM, held(2, 200, 50), ROOM.table.x0 + 50, 800);
  assert.equal(onTable.ok, true);
  assert.equal(onTable.spot.y, ROOM.table.y, 'on the table top');
  const under = place([], ROOM, held(3, 200, 50), ROOM.table.x0 - 5, 100);
  assert.equal(under.ok, true);
  assert.equal(under.spot.x, ROOM.table.x0 + 18, 'between the legs, under the table');
  assert.equal(under.spot.y, 0, 'on the floor');
  const beyond = place([], ROOM, held(4, 200, 50), 99999, 800);
  assert.equal(beyond.spot.x + 200, ROOM.width, 'never out of the room');
});

test('taking a box out lets what was on it come down', () => {
  const world = [box(1, 100, 18, 200, 50), box(2, 120, 68, 150, 40), box(3, 130, 108, 100, 30)];
  const after = lift(world, ROOM.fixed, 1);
  assert.deepEqual(after.map(item => [item.id, item.y]), [[2, 18], [3, 58]]);
  assert.deepEqual(settle(world, ROOM.fixed), world, 'what already rests does not move');
});

test('after any run of moves nothing overlaps and everything rests on something', () => {
  let seed = 7;
  const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const sizes = boxes(2).map(item => item.size);
  let { room, placed } = arrange(boxes(2), 16 / 9);
  let moved = 0;
  for (let step = 0; step < 400; step += 1) {
    const pick = placed[Math.floor(random() * placed.length)];
    const size = sizes[pick.id - 1];
    const pose = random() < 0.3 ? 'upright' : 'lying';
    const rest = lift(placed, room.fixed, pick.id);
    const result = place(rest, room, { id: pick.id, pose, ...extent(size, pose) }, Math.floor(random() * room.width), Math.floor(random() * room.height));
    // What does not fit goes back: the world stays as it was before the box was taken out.
    if (result.ok) { placed = result.placed; moved += 1; }
    assert.ok(sound(placed, room), `step ${step}: nothing overlaps`);
    assert.equal(placed.length, boxes(2).length);
    for (const item of placed) {
      const rests = item.y === 0 || [...room.fixed, ...placed].some(under => under !== item && under.y + under.h === item.y && under.x < item.x + item.w && item.x < under.x + under.w);
      assert.ok(rests, `step ${step}: box ${item.id} rests on something`);
    }
  }
  assert.ok(moved > 150, `enough moves fitted: ${moved}`);
});

test('a layout is put back as it was left; a new game waits on the table; a box that grew makes room for itself', () => {
  const all = boxes(2);
  const first = arrange(all, 16 / 9);
  const moved = place(lift(first.placed, first.room.fixed, 1), first.room, { id: 1, pose: 'upright', ...extent(all[0].size, 'upright') }, first.room.table.x0 + 40, 900);
  assert.equal(moved.ok, true);
  const saved = JSON.parse(JSON.stringify(snapshot(first.room, moved.placed)));
  assert.equal(isLayout(saved), true);
  const again = restore(saved, all);
  assert.deepEqual([...again.placed].sort((a, b) => a.id - b.id), [...moved.placed].sort((a, b) => a.id - b.id));
  assert.equal(at(again.placed, 1).pose, 'upright');

  const withNew = restore(saved, [...all, { id: 999, size: { long: 200, deep: 140, thick: 45 } }]);
  const fresh = at(withNew.placed, 999);
  assert.ok(fresh.x >= withNew.room.table.x0 && fresh.y >= withNew.room.table.y, 'the new game is on the table');
  assert.ok(sound(withNew.placed, withNew.room));

  const grown = all.map(item => (item.id === 2 ? { ...item, size: { ...item.size, thick: item.size.thick + 60 } } : item));
  const after = restore(saved, grown);
  assert.equal(after.placed.length, all.length);
  assert.ok(sound(after.placed, after.room), 'nothing goes through its neighbours');

  for (const bad of [null, {}, { inner: 1000, shelves: 2 }, { inner: 1000, shelves: 2, spots: { 1: [0, 0] } }, { inner: 'x', shelves: 2, spots: {} }]) assert.equal(isLayout(bad), false);
});

test('the flat shelf: the same piles on shelves of the width given, as many as it takes, the big boxes lowest', async () => {
  const { shelve } = await import('../src/domain/space.ts');
  const all = boxes();
  const narrow = shelve(all, 520, 250);
  const wide = shelve(all, 1600, 250);
  assert.equal(narrow.placed.length, all.length);
  assert.ok(narrow.shelves > wide.shelves, 'a narrower shelf needs more of them');
  for (const shelf of [narrow, wide]) {
    for (const box of shelf.placed) {
      assert.ok(box.x >= 18 && box.x + box.w <= shelf.width - 18, `box ${box.id} is between the sides`);
      assert.ok(!shelf.boards.some(board => overlaps(box, board)), `box ${box.id} does not go through a board`);
    }
    for (let i = 0; i < shelf.placed.length; i += 1) for (let j = i + 1; j < shelf.placed.length; j += 1) assert.ok(!overlaps(shelf.placed[i], shelf.placed[j]));
    const longest = Math.max(...shelf.placed.map(box => box.w));
    assert.ok(shelf.placed.some(box => box.w === longest && box.y === 18), 'the longest box is on the lowest board');
    assert.ok(shelf.height <= shelf.shelves * (250 + 18) + 18, 'never taller than whole bays');
    assert.ok(shelf.height >= Math.max(...shelf.placed.map(box => box.y + box.h)) + 18, 'the top board is above every box');
    assert.ok(shelf.boards.some(board => board.y === shelf.height - 18 && board.w === shelf.width), 'and closes the bookcase');
  }
  // A shelf narrower than the longest box widens to hold it.
  assert.ok(shelve(all, 100, 250).width >= 420 + 24 + 36);
  assert.deepEqual(shelve([], 520, 250).placed, []);
});

test('two fingers on the library: apart it comes closer, what was under them stays under them, and it never leaves the library', () => {
  const room = { width: 2000, height: 1000 };
  const whole = { zoom: 1, pan: { x: 0, y: 0 } };
  // 5 mm of the library in each pixel with all of it in sight.
  const units = 5;
  // Spread to double, around the middle of the picture: twice as close, and the middle stays in the middle.
  assert.deepEqual(pinch({ ...whole, mid: { x: 0, y: 0 }, spread: 100 }, { mid: { x: 0, y: 0 }, spread: 200 }, units, room), { zoom: 2, pan: { x: 0, y: 0 } });
  // Spread around a point to the right and above the middle: that point of the library stays under the fingers.
  const close = pinch({ ...whole, mid: { x: 60, y: -40 }, spread: 100 }, { mid: { x: 60, y: -40 }, spread: 200 }, units, room);
  assert.deepEqual(close, { zoom: 2, pan: { x: 150, y: 100 } });
  assert.equal(close.pan.x + (60 * units) / close.zoom, 60 * units, 'the point under the fingers is the same one as before');
  // Both fingers moved left without spreading, from closer: the library slides left with them.
  assert.deepEqual(pinch({ zoom: 2, pan: { x: 0, y: 0 }, mid: { x: 0, y: 0 }, spread: 100 }, { mid: { x: -40, y: 0 }, spread: 100 }, units, room), { zoom: 2, pan: { x: 100, y: 0 } });
  // Never closer than the most, nor farther than all of it in sight; and then it is back in the middle.
  assert.equal(pinch({ ...whole, mid: { x: 0, y: 0 }, spread: 10 }, { mid: { x: 0, y: 0 }, spread: 5000 }, units, room).zoom, ZOOM_MAX);
  assert.deepEqual(pinch({ zoom: 2, pan: { x: 300, y: 100 }, mid: { x: 0, y: 0 }, spread: 200 }, { mid: { x: 0, y: 0 }, spread: 20 }, units, room), whole);
  // The look stays inside the library: at twice as close, half of its width to each side of the middle at most.
  assert.deepEqual(withinRoom({ zoom: 2, pan: { x: 9000, y: -9000 } }, room), { zoom: 2, pan: { x: 500, y: -250 } });
  assert.deepEqual(withinRoom({ zoom: 0.2, pan: { x: 40, y: 40 } }, room), whole);
  // One finger dragged with the camera close: right and down by 20 pixels, the look goes left and up by 50 mm.
  assert.deepEqual(slide({ zoom: 2, pan: { x: 0, y: 0 } }, { x: 20, y: 20 }, units, room), { zoom: 2, pan: { x: -50, y: 50 } });
  assert.deepEqual(slide(whole, { x: 200, y: 0 }, units, room), whole, 'with all of it in sight there is nowhere to slide');
});

test('a game that is only loose objects, with no box measured, is a little box that stands upright', () => {
  const ducks = game(115, { format: ['Objects'] });
  assert.equal(standsAlone(ducks), true);
  assert.deepEqual(sizeOf(ducks), { long: 110, deep: 70, thick: 70 });
  // With a box measured it is a box as any other; and so is a game of cards, or of objects and something else.
  assert.equal(standsAlone(game(16, { format: ['Objects'], boxLong: 200, boxDeep: 140, boxThick: 45 })), false);
  assert.equal(standsAlone(game(1)), false);
  assert.equal(standsAlone(game(2, { format: ['Cards', 'Objects'] })), false);
  // With no place of its own yet it is put down standing: taller than wide. Another new game lies, as always.
  const sized = [ducks, game(116)].map(one => ({ id: one.id, size: sizeOf(one), stands: standsAlone(one) }));
  const start = arrange([{ id: 1, size: { long: 295, deep: 295, thick: 75 } }], 1.4);
  const { placed } = restore(snapshot(start.room, start.placed), [{ id: 1, size: { long: 295, deep: 295, thick: 75 } }, ...sized]);
  const spot = id => placed.find(item => item.id === id);
  assert.equal(spot(115).pose, 'upright');
  assert.deepEqual([spot(115).w, spot(115).h], [70, 110]);
  assert.equal(spot(116).pose, 'lying');
  // Left lying by a layout kept before it was known to stand: it stands all the same.
  const kept = snapshot(start.room, start.placed);
  const lying = restore({ ...kept, spots: { ...kept.spots, 115: [kept.inner + 200, 400, 0] } }, [{ id: 1, size: { long: 295, deep: 295, thick: 75 } }, ...sized]);
  assert.equal(lying.placed.find(item => item.id === 115).pose, 'upright');
});

test('a box let go by a hand rests with its middle over something: hanging by a corner, it is slid onto what holds it', () => {
  const room = buildRoom(900, 1);
  const floor = 18;
  const big = { id: 1, pose: 'lying', x: 100, y: floor, w: 300, h: 70, d: 300 };
  const held = { id: 2, pose: 'lying', w: 200, h: 40, d: 140 };
  // Let go with only its left corner over the big box (its middle is 60 mm past the edge).
  const loose = place([big], room, held, 360, 200);
  assert.deepEqual([loose.ok, loose.spot.x, loose.spot.y], [true, 360, floor + 70], 'as the library is put back, it stays where it was left');
  const firm = place([big], room, held, 360, 200, true);
  assert.deepEqual([firm.ok, firm.spot.y], [true, floor + 70]);
  assert.equal(firm.spot.x + held.w / 2 <= big.x + big.w, true, `its middle is over the big box (${firm.spot.x})`);
  assert.equal(firm.spot.x, 300, 'and it moved as little as it took');
  // With its middle already over the box, it stays where it was let go; and on the shelf itself anything holds.
  assert.equal(place([big], room, held, 250, 200, true).spot.x, 250);
  assert.deepEqual([place([big], room, held, 500, 30, true).spot.x, place([big], room, held, 500, 30, true).spot.y], [500, floor]);
  // The same to the left.
  assert.equal(place([big], room, held, -40 + 100 - 130, 200, true).spot.x >= 0, true);
  const left = place([{ ...big, x: 300 }], room, held, 150, 200, true);
  assert.equal(left.spot.x + held.w / 2 >= 300, true, `over its left edge (${left.spot.x})`);
});

test('a box picked up from below brings the pile on it along, and the pile is let go as one piece', () => {
  const room = buildRoom(1200, 1);
  const floor = 18;
  const world = [
    { id: 1, pose: 'lying', x: 100, y: floor, w: 300, h: 70, d: 300 },
    { id: 2, pose: 'lying', x: 120, y: floor + 70, w: 200, h: 40, d: 140 },
    { id: 3, pose: 'lying', x: 150, y: floor + 110, w: 100, h: 30, d: 100 },
    { id: 4, pose: 'lying', x: 600, y: floor, w: 200, h: 50, d: 200 },
  ];
  assert.deepEqual(pileOf(world, 1).map(box => box.id), [1, 2, 3], 'from the bottom: the three');
  assert.deepEqual(pileOf(world, 2).map(box => box.id), [2, 3], 'from the middle: it and what is on it');
  assert.deepEqual(pileOf(world, 3).map(box => box.id), [3]);
  assert.deepEqual(pileOf(world, 4).map(box => box.id), [4]);
  assert.deepEqual(pileOf(world, 9), []);
  assert.deepEqual(pileBlock(pileOf(world, 1)), { x: 100, y: floor, w: 300, h: 140 });
  // The pile of two, taken off the big box and let go on the other side of the shelf.
  const pile = pileOf(world, 2);
  const rest = settle(world.filter(box => !pile.includes(box)), room.fixed);
  const moved = placePile(rest, room, pile, 850, 200);
  assert.equal(moved.ok, true);
  const at = id => moved.placed.find(box => box.id === id);
  assert.deepEqual([at(2).x, at(2).y], [850, floor]);
  assert.deepEqual([at(3).x - at(2).x, at(3).y - at(2).y], [30, 40], 'the small one is still where it was on the other');
  assert.deepEqual([at(1).x, at(1).y, at(4).x], [100, floor, 600], 'and nothing else moved');
  assert.equal(sound(moved.placed, room), true);
  // Let go on top of the box at the right: the whole pile sits on it.
  const onTop = placePile(rest, room, pile, 600, 200);
  assert.deepEqual([onTop.ok, onTop.placed.find(box => box.id === 2).y, onTop.placed.find(box => box.id === 3).y], [true, floor + 50, floor + 90]);
});

test('how deep each box sits follows from where it is: near the front on a board, in the middle of the box under it', () => {
  const room = { depth: 320 };
  const world = [
    { id: 1, pose: 'lying', x: 100, y: 18, w: 300, h: 70, d: 300 },
    { id: 2, pose: 'lying', x: 120, y: 88, w: 200, h: 40, d: 140 },
    { id: 3, pose: 'lying', x: 130, y: 128, w: 250, h: 30, d: 200 },
    { id: 4, pose: 'lying', x: 600, y: 18, w: 420, h: 70, d: 420 },
  ];
  const depth = depthOf(world, room);
  // On the board: its front at the shelf's edge, or up to 14 mm in (and never out of the back).
  const front = id => depth.get(id) + world.find(box => box.id === id).d / 2;
  assert.ok(front(1) <= 0 && front(1) >= -14, `box 1 stands near the front (${front(1)})`);
  assert.ok(depth.get(1) - 150 >= -320, 'and inside the shelf');
  // A smaller box sits in the middle of the one that holds it; a deeper one has its front level with it.
  assert.equal(depth.get(2), depth.get(1));
  assert.equal(front(3), front(2), 'deeper than what holds it: their fronts are level');
  // Deeper than the shelf: against the back, sticking out at the front.
  assert.equal(depth.get(4) - 210, -320);
  assert.equal(front(4), 100);
  // Always the same for the same box, and not the same for every box.
  assert.deepEqual([...depthOf(world, room)], [...depth]);
  assert.equal(quirk(7), quirk(7));
  assert.ok(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(id => quirk(id).toFixed(3))).size > 6);
  assert.ok([1, 2, 3, 40, 115].every(id => quirk(id) >= 0 && quirk(id) < 1));
});
