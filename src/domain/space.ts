import type { Game, Layout } from '../types/index.ts';
import { boxKind } from './boxes.ts';
import { numberOf, textOf } from './filters.ts';

// The library in 3D, as numbers: how big each box is, and where everything stands. Whole millimetres, seen from the
// front: x goes right, y goes up, and a box's depth goes into the shelf. Nothing here draws; three.js only shows it.
//
// A box is either lying (its long side across, as Ángela piles them) or upright (its long side up). Nothing else:
// every box stays square to the shelf, so two boxes touch or overlap by plain subtraction.

export type Pose = 'lying' | 'upright';

/** A box as its game holds it: the long side, the other side of the lid, and how thick it is lying down. */
export interface BoxSize { long: number; deep: number; thick: number }

/** Something that takes up room: its left-bottom corner in the front plane, how wide and tall it is there, and its depth. */
export interface Block { x: number; y: number; w: number; h: number; d: number }
export interface Placed extends Block { id: number; pose: Pose }

/** The furniture: what cannot move (boards, sides, the table) and how much room the whole of it takes. */
export interface Room { width: number; height: number; depth: number; fixed: Block[]; shelves: number; inner: number; inside: { x0: number; x1: number }; table: { x0: number; x1: number; y: number } }

/** A single card is 0.3 mm thick. Thinner than this it could not be seen, nor picked up. */
export const THINNEST = 4;
const BOARD = 18;
/** Room between two boards: a big box (295 mm) stands upright in it. */
const BAY = 340;
const SHELF_DEPTH = 320;
const GAP = 12;
const TABLE_GAP = 140;
/** How high the table's top is: a low sideboard, with room under it. */
const TABLE_HEIGHT = 360;

const FALLBACK: Record<ReturnType<typeof boxKind>, BoxSize> = {
  tuck: { long: 135, deep: 100, thick: 35 },
  standard: { long: 200, deep: 140, thick: 45 },
  big: { long: 295, deep: 295, thick: 75 },
};

/** A game that has no box: a few loose objects (five ducks). It is drawn as a little box that stands upright. */
const LOOSE: BoxSize = { long: 110, deep: 70, thick: 70 };

/**
 * Whether a game is only objects and has no box measured: then it is not one more box lying on a pile, but a little
 * one standing on its own.
 */
export function standsAlone(game: Game): boolean {
  const format = game.values.format;
  return Array.isArray(format) && format.length === 1 && format[0] === 'Objects' && ['boxLong', 'boxDeep', 'boxThick'].every(field => numberOf(game, field) === null);
}

/** The size of a game's box. A game without one (just added) gets the usual box of its kind. */
export function sizeOf(game: Game): BoxSize {
  const long = numberOf(game, 'boxLong');
  const deep = numberOf(game, 'boxDeep');
  const thick = numberOf(game, 'boxThick');
  const usual = standsAlone(game) ? LOOSE : FALLBACK[boxKind(game)];
  return { long: Math.max(THINNEST, Math.round(long ?? usual.long)), deep: Math.max(THINNEST, Math.round(deep ?? usual.deep)), thick: Math.max(THINNEST, Math.round(thick ?? usual.thick)) };
}

/** A colour as #rrggbb, or '' when the game has none that can be read. */
export function colourOf(game: Game, field: 'boxColor' | 'boxAccent'): string {
  const value = textOf(game, field).trim();
  return /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : '';
}

/** Whether letters over a colour read better light or dark. */
export function inkOn(colour: string): 'light' | 'dark' {
  const [r, g, b] = [1, 3, 5].map(at => parseInt(colour.slice(at, at + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b > 0.6 ? 'dark' : 'light';
}

/** How much room a box takes in the front plane, lying or upright. */
export function extent(size: BoxSize, pose: Pose): { w: number; h: number; d: number } {
  return pose === 'lying' ? { w: size.long, h: size.thick, d: size.deep } : { w: size.thick, h: size.long, d: size.deep };
}

export const overlaps = (a: Block, b: Block): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** The bookcase with that many shelves of that width, and a low table beside it to leave boxes on. */
export function buildRoom(inner: number, shelves: number): Room {
  const tableWidth = Math.max(500, Math.round(inner * 0.34));
  const caseWidth = inner + BOARD * 2;
  const height = shelves * (BAY + BOARD) + BOARD;
  const fixed: Block[] = [
    { x: 0, y: 0, w: BOARD, h: height, d: SHELF_DEPTH },
    { x: caseWidth - BOARD, y: 0, w: BOARD, h: height, d: SHELF_DEPTH },
    ...Array.from({ length: shelves + 1 }, (_, level) => ({ x: BOARD, y: level * (BAY + BOARD), w: inner, h: BOARD, d: SHELF_DEPTH })),
    // The table, to leave boxes on: a top on two legs, open above, beside the bookcase.
    { x: caseWidth + TABLE_GAP, y: TABLE_HEIGHT - BOARD, w: tableWidth, h: BOARD, d: SHELF_DEPTH },
    { x: caseWidth + TABLE_GAP, y: 0, w: BOARD, h: TABLE_HEIGHT - BOARD, d: SHELF_DEPTH },
    { x: caseWidth + TABLE_GAP + tableWidth - BOARD, y: 0, w: BOARD, h: TABLE_HEIGHT - BOARD, d: SHELF_DEPTH },
  ];
  return { width: caseWidth + TABLE_GAP + tableWidth, height, depth: SHELF_DEPTH, fixed, shelves, inner, inside: { x0: BOARD, x1: BOARD + inner }, table: { x0: caseWidth + TABLE_GAP, x1: caseWidth + TABLE_GAP + tableWidth, y: TABLE_HEIGHT } };
}

/** `stands`: with no place of its own yet, it is put down upright (see `standsAlone`). */
interface Sized { id: number; size: BoxSize; stands?: boolean }

/** Piles of lying boxes, the longest at the bottom, none taller than a shelf allows. */
function pile(boxes: Sized[], bay = BAY): Sized[][] {
  const sorted = [...boxes].sort((a, b) => b.size.long - a.size.long || b.size.thick - a.size.thick || a.id - b.id);
  const piles: Sized[][] = [];
  const left = new Set(sorted);
  for (const base of sorted) {
    if (!left.has(base)) continue;
    const stack = [base];
    left.delete(base);
    let height = base.size.thick;
    // On top goes whatever is not much shorter than the base, so a pile looks like a pile and not like a pyramid.
    for (const next of sorted) {
      if (!left.has(next) || next.size.long < base.size.long * 0.62 || height + next.size.thick > bay - 14) continue;
      stack.push(next);
      left.delete(next);
      height += next.size.thick;
    }
    piles.push(stack);
  }
  return piles;
}

function fill(piles: Sized[][], inner: number, bay = BAY): { placed: Placed[]; shelves: number } {
  const placed: Placed[] = [];
  let shelf = 0;
  let x = GAP;
  for (const stack of piles) {
    const width = stack[0].size.long;
    if (x + width + GAP > inner && x > GAP) { shelf += 1; x = GAP; }
    let y = shelf * (bay + BOARD) + BOARD;
    for (const box of stack) {
      placed.push({ id: box.id, pose: 'lying', x: BOARD + x + Math.round((width - box.size.long) / 2), y, w: box.size.long, h: box.size.thick, d: box.size.deep });
      y += box.size.thick;
    }
    x += width + GAP;
  }
  return { placed, shelves: shelf + 1 };
}

/**
 * The flat shelf, for a phone: the same piles on shelves of a given width, as many shelves as it takes, to scroll
 * through. No table and nothing to move: it is rebuilt from the games every time. The lowest shelf comes first in
 * `boards`; y grows upwards, as everywhere here.
 */
export function shelve(boxes: Sized[], inner: number, bay = BAY): { width: number; height: number; shelves: number; boards: Block[]; placed: Placed[] } {
  const widest = Math.max(0, ...boxes.map(box => box.size.long)) + GAP * 2;
  const room = Math.max(inner, widest);
  const { placed, shelves } = fill(pile(boxes, bay), room, bay);
  const width = room + BOARD * 2;
  // The top shelf holds what was left over: it is only as tall as its tallest pile, not a whole empty bay.
  const topBase = (shelves - 1) * (bay + BOARD) + BOARD;
  const topBay = Math.min(bay, Math.max(40, ...placed.filter(box => box.y >= topBase).map(box => box.y + box.h - topBase)) + 16);
  const height = topBase + topBay + BOARD;
  const boards: Block[] = [
    ...Array.from({ length: shelves }, (_, level) => ({ x: 0, y: level * (bay + BOARD), w: width, h: BOARD, d: SHELF_DEPTH })),
    { x: 0, y: height - BOARD, w: width, h: BOARD, d: SHELF_DEPTH },
    { x: 0, y: 0, w: BOARD, h: height, d: SHELF_DEPTH },
    { x: width - BOARD, y: 0, w: BOARD, h: height, d: SHELF_DEPTH },
  ];
  return { width, height, shelves, boards, placed };
}

/**
 * Everything on the shelves, tidy, for the first time the library is seen: piles of lying boxes, the big ones low.
 * The bookcase is made as wide as the screen asks: `aspect` is the screen's width over its height, and the whole of
 * it has to fit without scrolling.
 */
export function arrange(boxes: Sized[], aspect: number): { room: Room; placed: Placed[] } {
  const piles = pile(boxes);
  const widest = Math.max(300, ...boxes.map(box => box.size.long)) + GAP * 2;
  let best: { room: Room; placed: Placed[]; off: number } | null = null;
  for (let inner = Math.ceil(widest / 100) * 100; inner <= 6000; inner += 100) {
    const { placed, shelves } = fill(piles, inner);
    const room = buildRoom(inner, shelves);
    const off = Math.abs(Math.log(room.width / room.height / aspect));
    if (!best || off < best.off) best = { room, placed, off };
  }
  if (!best) throw new Error('No room could be made.');
  return { room: best.room, placed: best.placed };
}

// --- Moving boxes ---
//
// A box in the hand is out of the world. Letting it go at a point asks one question, answered by `place`: with the
// box there, where does everything end up? It comes down onto whatever is under it (a board, the table, another box),
// the boxes in its way slide aside with whatever is piled on them, and what loses its support falls. When something
// would have to go through a board or out of the room, it does not fit, and nothing moves.

/** How far above a surface the hand may be and still mean that surface. */
const REACH = 40;
const sameColumn = (a: Block, b: Block): boolean => a.x < b.x + b.w && b.x < a.x + a.w;
const top = (block: Block): number => block.y + block.h;

/** Everything comes down until it rests on something. Nothing moves sideways. */
export function settle(placed: Placed[], fixed: Block[]): Placed[] {
  const done: Placed[] = [];
  for (const box of [...placed].sort((a, b) => a.y - b.y || a.x - b.x || a.id - b.id)) {
    let y = 0;
    for (const under of fixed) if (sameColumn(box, under) && top(under) <= box.y && top(under) > y) y = top(under);
    for (const under of done) if (sameColumn(box, under) && top(under) <= box.y && top(under) > y) y = top(under);
    done.push(y === box.y ? box : { ...box, y });
  }
  return done;
}

/** A box is taken out: what was on it comes down. */
export function lift(placed: Placed[], fixed: Block[], id: number): Placed[] {
  return settle(placed.filter(box => box.id !== id), fixed);
}

/** Nothing overlaps, nothing goes through the furniture, and everything is inside the room. */
export function sound(placed: Placed[], room: Room): boolean {
  for (let i = 0; i < placed.length; i += 1) {
    const box = placed[i];
    if (box.x < 0 || box.x + box.w > room.width || box.y < 0) return false;
    if (room.fixed.some(board => overlaps(box, board))) return false;
    for (let j = i + 1; j < placed.length; j += 1) if (overlaps(box, placed[j])) return false;
  }
  return true;
}

export interface Held { id: number; pose: Pose; w: number; h: number; d: number }

/**
 * The world with the held box let go at (x, y), its left-bottom corner. `placed` is everything else.
 * ok: it fits, and `placed` is how everything ends up, the box included. Not ok: `placed` comes back as it was,
 * without the box, and `spot` is where it was tried.
 *
 * `firm`: the box has to rest with its middle over something, as a real one does: hanging by a corner it would tip
 * over. It is slid onto what holds it, by as little as it takes. Asked for when a hand lets a box go; not when the
 * library is put back as it was left, which keeps every box where it was.
 */
export function place(placed: Placed[], room: Room, held: Held, wantX: number, wantY: number, firm = false): { ok: boolean; placed: Placed[]; spot: Placed } {
  const { w, h } = held;
  const no = (x: number, y: number) => ({ ok: false, placed, spot: { ...held, x, y } });
  let x = Math.min(Math.max(0, Math.round(wantX)), room.width - w);
  const landing = (at: number) => {
    let y = 0;
    for (const under of [...room.fixed, ...placed]) if (under.x < at + w && at < under.x + under.w && top(under) <= wantY + REACH && top(under) > y) y = top(under);
    return y;
  };
  let y = landing(x);

  // Between which boards the box has to fit, at that height. A board across its middle: it is too tall for there.
  const centre = x + w / 2;
  let left = 0;
  let right = room.width;
  for (const board of room.fixed) {
    if (board.y >= y + h || top(board) <= y) continue;
    if (board.x + board.w <= centre) left = Math.max(left, board.x + board.w);
    else if (board.x >= centre) right = Math.min(right, board.x);
    else return no(x, y);
  }
  if (right - left < w) return no(x, y);
  const slid = Math.min(Math.max(x, left), right - w);
  if (slid !== x) {
    x = slid;
    y = landing(x);
    if (room.fixed.some(board => overlaps({ x, y, w, h, d: held.d }, board))) return no(x, y);
  }
  if (firm) {
    // What is right under the box, as stretches of its width. On the floor of the room everything holds.
    const holding = (at: number, height: number) => [...room.fixed, ...placed].filter(under => top(under) === height && under.x < at + w && at < under.x + under.w).map(under => [under.x, under.x + under.w] as const);
    for (let tries = 0; tries < 3 && y > 0; tries += 1) {
      const middle = x + w / 2;
      const under = holding(x, y);
      if (under.some(([from, to]) => from <= middle && middle <= to)) break;
      if (under.length === 0 || tries === 2) return no(x, y);
      // Onto the nearest edge of what holds it: its middle ends up just over it.
      const edge = under.map(([from, to]) => (middle < from ? from : to)).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0];
      x = Math.min(Math.max(left, Math.round(edge - w / 2)), right - w);
      y = landing(x);
      if (room.fixed.some(board => overlaps({ x, y, w, h, d: held.d }, board))) return no(x, y);
    }
  }
  const spot: Placed = { ...held, x, y };

  // What is in the way slides aside, to the side it is already on, taking along what is piled on it.
  const boxes = placed.map(box => ({ ...box }));
  let budget = boxes.length * 8 + 50;
  const riders = (base: Placed): Set<Placed> => {
    const group = new Set<Placed>([base]);
    for (let grew = true; grew;) {
      grew = false;
      for (const box of boxes) {
        if (group.has(box)) continue;
        for (const member of group) if (box.y === top(member) && sameColumn(box, member)) { group.add(box); grew = true; break; }
      }
    }
    return group;
  };
  const shove = (start: Placed, by: number): boolean => {
    if ((budget -= 1) < 0) return false;
    const group = riders(start);
    for (const box of group) box.x += by;
    for (const box of group) {
      if (box.x < 0 || box.x + box.w > room.width || room.fixed.some(board => overlaps(box, board))) return false;
    }
    for (const box of group) {
      for (const other of boxes) {
        if (group.has(other) || !overlaps(box, other)) continue;
        if (!shove(other, by < 0 ? box.x - (other.x + other.w) : box.x + box.w - other.x)) return false;
      }
    }
    return true;
  };
  for (;;) {
    const inTheWay = boxes.find(box => overlaps(box, spot));
    if (!inTheWay) break;
    const toTheLeft = inTheWay.x + inTheWay.w / 2 < centre;
    if (!shove(inTheWay, toTheLeft ? x - (inTheWay.x + inTheWay.w) : x + w - inTheWay.x)) return no(x, y);
  }

  const after = settle([...boxes, spot], room.fixed);
  if (!sound(after, room)) return no(x, y);
  return { ok: true, placed: after, spot: after.find(box => box.id === held.id) ?? spot };
}

/** A number from 0 to 1 that is always the same for the same box: what makes each one a little its own, as when it is put down by hand. */
export function quirk(id: number, salt = 0): number {
  const wave = Math.sin(id * 127.1 + salt * 311.7) * 43758.5453;
  return wave - Math.floor(wave);
}

/**
 * How far into the shelf the middle of each box is: 0 is the shelf's front edge, and into the shelf is negative.
 * Nothing of this is kept: it follows from where the boxes are. On a board, a box stands near the front edge, a
 * little in, each one its own little; one deeper than the shelf goes against the back and sticks out at the front.
 * On another box, it sits in the middle of that one; deeper than it, their fronts are level.
 */
export function depthOf(placed: Placed[], room: Pick<Room, 'depth'>): Map<number, number> {
  const middles = new Map<number, number>();
  const shared = (a: Block, b: Block) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  for (const box of [...placed].sort((a, b) => a.y - b.y || a.x - b.x || a.id - b.id)) {
    // What holds it: the box right under it that it shares the most width with.
    const holder = placed.filter(other => other.id !== box.id && middles.has(other.id) && top(other) === box.y && sameColumn(other, box)).sort((a, b) => shared(b, box) - shared(a, box))[0];
    if (holder) {
      const middle = middles.get(holder.id) as number;
      middles.set(box.id, box.d <= holder.d ? middle : middle + holder.d / 2 - box.d / 2);
    } else if (box.d >= room.depth) middles.set(box.id, -room.depth + box.d / 2);
    else middles.set(box.id, -box.d / 2 - Math.round(quirk(box.id) * Math.min(14, room.depth - box.d)));
  }
  return middles;
}

/** A box and everything that rests on it, and on those: the pile that comes along when it is picked up from below. */
export function pileOf(placed: Placed[], id: number): Placed[] {
  const base = placed.find(box => box.id === id);
  if (!base) return [];
  const pile = [base];
  for (let grew = true; grew;) {
    grew = false;
    for (const box of placed) {
      if (pile.includes(box)) continue;
      if (pile.some(member => box.y === top(member) && sameColumn(box, member))) { pile.push(box); grew = true; }
    }
  }
  return pile;
}

/** The room a pile takes, as one block: from its lowest left corner to its highest right one. */
export function pileBlock(pile: Placed[]): { x: number; y: number; w: number; h: number } {
  const x = Math.min(...pile.map(box => box.x));
  const y = Math.min(...pile.map(box => box.y));
  return { x, y, w: Math.max(...pile.map(box => box.x + box.w)) - x, h: Math.max(...pile.map(top)) - y };
}

/**
 * A pile let go as one piece, with the lower-left corner of its block at (x, y): every box of it keeps its place
 * in the pile. `placed` is everything else. As `place`, and always firm: it is a hand that lets it go.
 */
export function placePile(placed: Placed[], room: Room, pile: Placed[], wantX: number, wantY: number): { ok: boolean; placed: Placed[]; spot: Placed } {
  const base = pile[0];
  if (pile.length === 1) return place(placed, room, { id: base.id, pose: base.pose, w: base.w, h: base.h, d: base.d }, wantX, wantY, true);
  const block = pileBlock(pile);
  const whole = place(placed, room, { id: base.id, pose: base.pose, w: block.w, h: block.h, d: base.d }, wantX, wantY, true);
  if (!whole.ok) return whole;
  const members = pile.map(box => ({ ...box, x: whole.spot.x + (box.x - block.x), y: whole.spot.y + (box.y - block.y) }));
  const after = settle([...whole.placed.filter(box => box.id !== base.id), ...members], room.fixed);
  if (!sound(after, room)) return { ok: false, placed, spot: whole.spot };
  return { ok: true, placed: after, spot: whole.spot };
}

// --- Remembering where everything is ---

export type { Layout };

export function snapshot(room: Room, placed: Placed[]): Layout {
  return { inner: room.inner, shelves: room.shelves, spots: Object.fromEntries(placed.map(box => [String(box.id), [box.x, box.y, box.pose === 'upright' ? 1 : 0]])) };
}

/**
 * The room and the boxes as they were left. Each box is put back from the bottom up, so one whose size was changed
 * since makes room for itself instead of going through its neighbours. A game with no place yet (a new one), or one
 * that no longer fits where it was, is left on the table.
 */
export function restore(layout: Layout, boxes: Sized[]): { room: Room; placed: Placed[] } {
  const room = buildRoom(layout.inner, layout.shelves);
  const spots = boxes.map(box => ({ box, spot: layout.spots[String(box.id)] }));
  let placed: Placed[] = [];
  const homeless: Sized[] = [];
  for (const { box, spot } of spots.filter(item => item.spot).sort((a, b) => a.spot[1] - b.spot[1] || a.spot[0] - b.spot[0])) {
    // What stands on its own always stands: that is what tells it from a box, and a phone has no way to turn one.
    const pose: Pose = box.stands || spot[2] === 1 ? 'upright' : 'lying';
    const result = place(placed, room, { id: box.id, pose, ...extent(box.size, pose) }, spot[0], spot[1]);
    if (result.ok) placed = result.placed; else homeless.push(box);
  }
  for (const box of [...homeless, ...spots.filter(item => !item.spot).map(item => item.box)]) {
    // On the table, from above: on top of whatever is already there. Lying, but for what stands on its own.
    const pose: Pose = box.stands ? 'upright' : 'lying';
    const held: Held = { id: box.id, pose, ...extent(box.size, pose) };
    const result = place(placed, room, held, room.table.x0 + 30, room.height * 4);
    placed = result.ok ? result.placed : [...placed, { ...held, x: room.table.x0, y: room.height * 2 }];
  }
  return { room, placed };
}

/** The same room and every box in the same place. */
export function sameLayout(a: Layout | null | undefined, b: Layout | null | undefined): boolean {
  if (!a || !b) return !a && !b;
  const ids = Object.keys(a.spots);
  return a.inner === b.inner && a.shelves === b.shelves && ids.length === Object.keys(b.spots).length
    && ids.every(id => { const one = a.spots[id]; const other = b.spots[id]; return Boolean(other) && one[0] === other[0] && one[1] === other[1] && one[2] === other[2]; });
}

/** Whether a saved layout can be read at all. */
export function isLayout(value: unknown): value is Layout {
  if (!value || typeof value !== 'object') return false;
  const { inner, shelves, spots } = value as Partial<Layout>;
  return Number.isInteger(inner) && Number.isInteger(shelves) && (inner as number) >= 300 && (shelves as number) >= 1 && (shelves as number) <= 40 && Boolean(spots) && typeof spots === 'object'
    && Object.values(spots as object).every(spot => Array.isArray(spot) && spot.length === 3 && Number.isFinite(spot[0]) && Number.isFinite(spot[1]) && (spot[2] === 0 || spot[2] === 1));
}

// ---- Two fingers on the library, as on a map -------------------------------------------------------------------

/** How close the camera may come: this many times nearer than where the whole library fits. */
export const ZOOM_MAX = 6;

/** A point of the screen measured from the middle of the picture, in pixels, y down; or of the library's front, in mm, y up. */
export interface Spot { x: number; y: number }

/** What the camera looks at: how many times closer than the whole library in sight, and how far from its middle, in mm. */
export interface Look { zoom: number; pan: Spot }

const between = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The look kept inside the library: closer, it may slide as far as its edges; with all of it in sight, not at all. */
export function withinRoom(look: Look, room: { width: number; height: number }): Look {
  const zoom = between(look.zoom, 1, ZOOM_MAX);
  const reach = (size: number) => (size / 2) * (1 - 1 / zoom);
  // `|| 0`: the middle is 0, never -0.
  return { zoom, pan: { x: between(look.pan.x, -reach(room.width), reach(room.width)) || 0, y: between(look.pan.y, -reach(room.height), reach(room.height)) || 0 } };
}

/**
 * Two fingers moved: apart, the camera comes closer; together, it steps back; and what was under them stays under
 * them, so moving both slides the library. `start` is the look and the fingers when the second one touched; `units`
 * is how many mm of the library's front a pixel shows with all of it in sight.
 */
export function pinch(start: Look & { mid: Spot; spread: number }, now: { mid: Spot; spread: number }, units: number, room: { width: number; height: number }): Look {
  const zoom = between(start.zoom * (now.spread / Math.max(1, start.spread)), 1, ZOOM_MAX);
  const under = { x: start.pan.x + (start.mid.x * units) / start.zoom, y: start.pan.y - (start.mid.y * units) / start.zoom };
  return withinRoom({ zoom, pan: { x: under.x - (now.mid.x * units) / zoom, y: under.y + (now.mid.y * units) / zoom } }, room);
}

/** One finger dragged with the camera close: the library slides with it. */
export function slide(start: Look, moved: Spot, units: number, room: { width: number; height: number }): Look {
  return withinRoom({ zoom: start.zoom, pan: { x: start.pan.x - (moved.x * units) / start.zoom, y: start.pan.y + (moved.y * units) / start.zoom } }, room);
}
