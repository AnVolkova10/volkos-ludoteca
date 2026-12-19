import type { Game } from '../types/index.ts';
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
export interface Room { width: number; height: number; depth: number; fixed: Block[]; shelves: number; inside: { x0: number; x1: number }; table: { x0: number; x1: number; y: number } }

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

/** The size of a game's box. A game without one (just added) gets the usual box of its kind. */
export function sizeOf(game: Game): BoxSize {
  const long = numberOf(game, 'boxLong');
  const deep = numberOf(game, 'boxDeep');
  const thick = numberOf(game, 'boxThick');
  const usual = FALLBACK[boxKind(game)];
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
  return { width: caseWidth + TABLE_GAP + tableWidth, height, depth: SHELF_DEPTH, fixed, shelves, inside: { x0: BOARD, x1: BOARD + inner }, table: { x0: caseWidth + TABLE_GAP, x1: caseWidth + TABLE_GAP + tableWidth, y: TABLE_HEIGHT } };
}

interface Sized { id: number; size: BoxSize }

/** Piles of lying boxes, the longest at the bottom, none taller than a shelf allows. */
function pile(boxes: Sized[]): Sized[][] {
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
      if (!left.has(next) || next.size.long < base.size.long * 0.62 || height + next.size.thick > BAY - 14) continue;
      stack.push(next);
      left.delete(next);
      height += next.size.thick;
    }
    piles.push(stack);
  }
  return piles;
}

function fill(piles: Sized[][], inner: number): { placed: Placed[]; shelves: number } {
  const placed: Placed[] = [];
  let shelf = 0;
  let x = GAP;
  for (const stack of piles) {
    const width = stack[0].size.long;
    if (x + width + GAP > inner && x > GAP) { shelf += 1; x = GAP; }
    let y = shelf * (BAY + BOARD) + BOARD;
    for (const box of stack) {
      placed.push({ id: box.id, pose: 'lying', x: BOARD + x + Math.round((width - box.size.long) / 2), y, w: box.size.long, h: box.size.thick, d: box.size.deep });
      y += box.size.thick;
    }
    x += width + GAP;
  }
  return { placed, shelves: shelf + 1 };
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
