// A solo roll-and-write played on a board: a pawn moves as the die says and gathers what it steps on. Pure: the
// screen (src/screens/Pawn.tsx) only shows this and keeps it on the device. A sheet is data (`PawnLevel`): the
// rules live here, once, so another sheet is another file and no new code.

export type ThingKind = 'heart' | 'coin' | 'virus' | 'key' | 'sword' | 'chest' | 'cage' | 'enemy' | 'exit';
export interface Cell { row: number; col: number }
export interface Thing extends Cell { kind: ThingKind; amount?: number }
/** One sheet: the board, where the pawn starts and what it starts with. */
export interface PawnLevel { id: string; name: string; size: number; hearts: number; coins: number; start: Cell; things: Thing[] }

/** What the rulebook leaves open, decided in one place. */
export const PAWN_RULES = {
  /** The rulebook asks for a direction that fits the whole move when there is one; its author allowed any. */
  mustCompleteWhenPossible: false,
  /**
   * How many knight jumps a 2 gives. The rulebook's wording can be read as one or as two; whoever plays it reads
   * one: what it lands on counts, what it flies over does not.
   */
  knightJumps: 1,
  /** With two jumps: whether the square between them is stepped on. */
  knightMiddleCounts: false,
  /** Stepping again on a used square: so many times for a coin, so many more for a heart, and no more. */
  revisits: { forCoin: 3, forHeart: 2 },
  cagePrice: 8,
} as const;

export type Style = 'straight' | 'diagonal' | 'knight';
export interface Direction { dr: number; dc: number }

/** What a step did, for the screen to tell. */
export type PawnEvent =
  | { type: 'heart' | 'coin'; cell: Cell; amount: number }
  | { type: 'virus' | 'key' | 'sword' | 'freed' | 'cageShut' | 'chestShut' | 'exit'; cell: Cell }
  /** A used square ahead that could no longer be paid for: the pawn stopped short of it. */
  | { type: 'closed'; cell: Cell }
  | { type: 'paidCage'; cell: Cell; amount: number }
  | { type: 'chest'; cell: Cell; amount: number }
  | { type: 'battle'; cell: Cell; pawn: number; rival: number; won: boolean }
  | { type: 'unarmed'; cell: Cell }
  | { type: 'revisit'; cell: Cell; paid: 'coin' | 'heart' };

export interface PawnState {
  level: PawnLevel;
  at: Cell;
  hearts: number;
  coins: number;
  /** Squares stepped on, and things already dealt with, as "row,col". */
  used: string[];
  taken: string[];
  hasKey: boolean;
  hasSword: boolean;
  freed: boolean;
  revisits: number;
  /** The die of this turn, and what is left of its move. Null between turns. */
  die: number | null;
  move: null | { style: Style; left: number; from: Direction | null };
  /** The pawn went by the way out with the piece freed: the sheet may be ended now. */
  canLeave: boolean;
  status: 'playing' | 'won' | 'lost';
  lostBy: null | 'hearts' | 'stuck';
  turns: number;
  /** What happened in the last choice. */
  events: PawnEvent[];
  /** Where the last choice went, square by square. */
  trail: Cell[];
}

const STRAIGHT: Direction[] = [{ dr: -1, dc: 0 }, { dr: 1, dc: 0 }, { dr: 0, dc: -1 }, { dr: 0, dc: 1 }];
const DIAGONAL: Direction[] = [{ dr: -1, dc: -1 }, { dr: -1, dc: 1 }, { dr: 1, dc: -1 }, { dr: 1, dc: 1 }];
const KNIGHT: Direction[] = [
  { dr: -2, dc: -1 }, { dr: -2, dc: 1 }, { dr: -1, dc: -2 }, { dr: -1, dc: 2 },
  { dr: 1, dc: -2 }, { dr: 1, dc: 2 }, { dr: 2, dc: -1 }, { dr: 2, dc: 1 },
];

export const keyOf = (cell: Cell) => `${cell.row},${cell.col}`;
const same = (a: Cell, b: Cell) => a.row === b.row && a.col === b.col;
const step = (cell: Cell, d: Direction): Cell => ({ row: cell.row + d.dr, col: cell.col + d.dc });
const opposite = (a: Direction, b: Direction) => a.dr === -b.dr && a.dc === -b.dc;

/** How the die moves the pawn: odd, straight; 4 and 6, diagonal; 2, as a knight. */
export function styleOf(die: number): Style {
  if (die === 2) return 'knight';
  return die % 2 === 1 ? 'straight' : 'diagonal';
}

export function thingAt(level: PawnLevel, cell: Cell): Thing | null {
  return level.things.find(thing => same(thing, cell)) ?? null;
}

const exitOf = (level: PawnLevel) => level.things.find(thing => thing.kind === 'exit') ?? null;
const inside = (level: PawnLevel, cell: Cell) => cell.row >= 0 && cell.col >= 0 && cell.row < level.size && cell.col < level.size;

/** A square the pawn can step on: on the board, and not the way out while the piece is still caged. */
function open(state: PawnState, cell: Cell) {
  if (!inside(state.level, cell)) return false;
  const exit = exitOf(state.level);
  return !(exit && same(exit, cell) && !state.freed);
}

/** What stepping again on a used square would cost now, or null when it cannot be paid. */
function revisitPrice(revisits: number, coins: number): 'coin' | 'heart' | null {
  const { forCoin, forHeart } = PAWN_RULES.revisits;
  if (revisits < forCoin) return coins > 0 ? 'coin' : null;
  return revisits < forCoin + forHeart ? 'heart' : null;
}

/**
 * How many squares of a run can be walked from here, paying for the used ones; 0 when one of them cannot be paid.
 * The purse is followed along the way: coins picked up before a used square pay for it, and coins that are sure to
 * go (the cage, a rival met without a sword) are gone. Where a die decides (a chest, a battle) the best is assumed:
 * if it turns out otherwise, the pawn stops short of the square (runPawn).
 */
function reach(state: PawnState, d: Direction, left: number): number {
  let cell = state.at;
  let { revisits, coins, hasKey, hasSword } = state;
  let walked = 0;
  while (walked < left) {
    cell = step(cell, d);
    if (!open(state, cell)) break;
    const key = keyOf(cell);
    if (state.used.includes(key)) {
      const price = revisitPrice(revisits, coins);
      // A used square that cannot be paid for closes the way, whatever lies beyond.
      if (!price) return 0;
      revisits += 1;
      if (price === 'coin') coins -= 1;
    }
    const thing = thingAt(state.level, cell);
    if (thing && !state.taken.includes(key)) {
      if (thing.kind === 'coin') coins += thing.amount ?? 1;
      else if (thing.kind === 'key') hasKey = true;
      else if (thing.kind === 'sword') hasSword = true;
      else if (thing.kind === 'chest' && hasKey) coins += 1;
      else if (thing.kind === 'cage' && !hasKey && coins >= PAWN_RULES.cagePrice) coins -= PAWN_RULES.cagePrice;
      else if (thing.kind === 'enemy') coins = hasSword ? coins + 2 : Math.max(0, coins - 1);
    }
    walked += 1;
  }
  return walked;
}

/** The squares a run this way would cross, as far as can be told before a die is thrown: where its arrow goes. */
export function wayOf(state: PawnState, d: Direction): Cell[] {
  const cells: Cell[] = [];
  let cell = state.at;
  for (let left = state.move && state.move.style !== 'knight' ? reach(state, d, state.move.left) : 0; left > 0; left -= 1) {
    cell = step(cell, d);
    cells.push(cell);
  }
  return cells;
}

export function startPawn(level: PawnLevel): PawnState {
  return {
    level, at: { ...level.start }, hearts: level.hearts, coins: level.coins,
    used: [keyOf(level.start)], taken: [], hasKey: false, hasSword: false, freed: false, revisits: 0,
    die: null, move: null, canLeave: false, status: 'playing', lostBy: null, turns: 0, events: [], trail: [],
  };
}

/** The directions a run can take now: at the start of the move, or where it turns at an edge. */
export function directions(state: PawnState): Direction[] {
  const move = state.move;
  if (state.status !== 'playing' || !move || move.style === 'knight') return [];
  const all = (move.style === 'straight' ? STRAIGHT : DIAGONAL).filter(d => reach(state, d, move.left) > 0);
  if (move.from) {
    // A turn at the edge does not go back the way it came, unless nothing else is left (a corner, on a diagonal).
    const forward = all.filter(d => !opposite(d, move.from!));
    return forward.length > 0 ? forward : all;
  }
  if (PAWN_RULES.mustCompleteWhenPossible) {
    const whole = all.filter(d => reach(state, d, move.left) === move.left);
    if (whole.length > 0) return whole;
  }
  return all;
}

/** The squares a knight jump can land on now. The last jump lands for real: a used square must be paid for. */
export function jumps(state: PawnState): Cell[] {
  const move = state.move;
  if (state.status !== 'playing' || !move || move.style !== 'knight') return [];
  const lands = move.left === 1 || PAWN_RULES.knightMiddleCounts;
  return KNIGHT.map(d => step(state.at, d)).filter(cell =>
    open(state, cell) && (!lands || !state.used.includes(keyOf(cell)) || revisitPrice(state.revisits, state.coins) !== null));
}

const stuck = (state: PawnState): PawnState => ({ ...state, status: 'lost', lostBy: 'stuck', move: null });

/** Starts a turn with the die that came up. With nowhere to go, the sheet is lost and played again. */
export function rollPawn(state: PawnState, die: number): PawnState {
  if (state.status !== 'playing' || state.move) return state;
  const style = styleOf(die);
  const next: PawnState = {
    ...state, die, move: { style, left: style === 'knight' ? PAWN_RULES.knightJumps : die, from: null }, canLeave: false, events: [], trail: [],
  };
  const somewhere = style === 'knight' ? jumps(next).length > 0 : directions(next).length > 0;
  return somewhere ? next : stuck(next);
}

/** Whether the pawn is on the way out or beside it. */
function byExit(level: PawnLevel, cell: Cell) {
  const exit = exitOf(level);
  return exit !== null && Math.abs(exit.row - cell.row) <= 1 && Math.abs(exit.col - cell.col) <= 1;
}

/** Steps on a square: pays if it was used, and deals with what is there the first time. */
function land(state: PawnState, cell: Cell, dice: () => number): PawnState {
  const s: PawnState = { ...state, at: cell, used: [...state.used], taken: [...state.taken], events: [...state.events], trail: [...state.trail, cell] };
  const key = keyOf(cell);
  if (s.used.includes(key)) {
    // Whoever sends the pawn here has made sure it can pay (directions, jumps, runPawn).
    const paid = revisitPrice(s.revisits, s.coins);
    if (paid === 'coin') s.coins -= 1;
    else s.hearts -= 1;
    s.revisits += 1;
    s.events.push({ type: 'revisit', cell, paid: paid ?? 'heart' });
  } else s.used.push(key);

  const thing = thingAt(s.level, cell);
  if (thing && !s.taken.includes(key)) {
    let done = true;
    switch (thing.kind) {
      case 'heart': s.hearts += thing.amount ?? 1; s.events.push({ type: 'heart', cell, amount: thing.amount ?? 1 }); break;
      case 'coin': s.coins += thing.amount ?? 1; s.events.push({ type: 'coin', cell, amount: thing.amount ?? 1 }); break;
      case 'virus': s.hearts -= 1; s.events.push({ type: 'virus', cell }); break;
      case 'key': s.hasKey = true; s.events.push({ type: 'key', cell }); break;
      case 'sword': s.hasSword = true; s.events.push({ type: 'sword', cell }); break;
      case 'chest':
        if (s.hasKey) { const amount = dice(); s.coins += amount; s.events.push({ type: 'chest', cell, amount }); }
        else s.events.push({ type: 'chestShut', cell });
        break;
      case 'cage':
        if (s.hasKey) { s.freed = true; s.events.push({ type: 'freed', cell }); }
        else if (s.coins >= PAWN_RULES.cagePrice) {
          s.coins -= PAWN_RULES.cagePrice; s.freed = true; s.events.push({ type: 'paidCage', cell, amount: PAWN_RULES.cagePrice });
        } else { done = false; s.events.push({ type: 'cageShut', cell }); }
        break;
      case 'enemy':
        if (s.hasSword) {
          const pawn = dice();
          const rival = dice();
          const won = pawn > rival;
          s.hearts += won ? 2 : -2;
          s.coins = Math.max(0, s.coins + (won ? 2 : -2));
          s.events.push({ type: 'battle', cell, pawn, rival, won });
        } else { s.hearts -= 1; s.coins = Math.max(0, s.coins - 1); s.events.push({ type: 'unarmed', cell }); }
        break;
      case 'exit': done = false; s.events.push({ type: 'exit', cell }); break;
    }
    if (done) s.taken.push(key);
  }
  if (s.freed && byExit(s.level, cell)) s.canLeave = true;
  if (s.hearts <= 0) return { ...s, hearts: 0, status: 'lost', lostBy: 'hearts', move: null };
  return s;
}

/** Closes the turn: the die is spent. */
const endTurn = (state: PawnState): PawnState => ({ ...state, die: null, move: null, turns: state.turns + 1 });

/** Runs in a direction until the move is spent or an edge stops it; then the turn ends, or it waits for a turn. */
export function runPawn(state: PawnState, d: Direction, dice: () => number): PawnState {
  if (!directions(state).some(one => one.dr === d.dr && one.dc === d.dc) || !state.move) return state;
  let s: PawnState = { ...state, events: [], trail: [] };
  let left = state.move.left;
  while (left > 0 && open(s, step(s.at, d))) {
    const ahead = step(s.at, d);
    // What could be paid when the way was chosen may not be any more (a battle lost on the way took the coins): the
    // pawn stops short of the used square, and the move ends there.
    if (s.used.includes(keyOf(ahead)) && revisitPrice(s.revisits, s.coins) === null) {
      return endTurn({ ...s, events: [...s.events, { type: 'closed', cell: ahead }] });
    }
    s = land(s, ahead, dice);
    left -= 1;
    if (s.status !== 'playing') return s;
  }
  if (left === 0) return endTurn(s);
  const turning: PawnState = { ...s, move: { style: state.move.style, left, from: d } };
  return directions(turning).length > 0 ? turning : stuck(turning);
}

/** One knight jump. The last one lands; with two jumps to a 2, the first only carries the pawn over. */
export function jumpPawn(state: PawnState, to: Cell, dice: () => number): PawnState {
  if (!jumps(state).some(cell => same(cell, to)) || !state.move) return state;
  const last = state.move.left === 1;
  if (!last && !PAWN_RULES.knightMiddleCounts) {
    const carried: PawnState = { ...state, at: to, move: { ...state.move, left: 1 }, events: [], trail: [to] };
    return jumps(carried).length > 0 ? carried : stuck(carried);
  }
  const s = land({ ...state, events: [], trail: last ? state.trail : [] }, to, dice);
  if (s.status !== 'playing') return s;
  if (last) return endTurn(s);
  const next: PawnState = { ...s, move: { ...state.move, left: 1 } };
  return jumps(next).length > 0 ? next : stuck(next);
}

/** Ends the sheet at the way out. Only between turns, with the piece freed and the pawn having gone by. */
export function leavePawn(state: PawnState): PawnState {
  if (state.status !== 'playing' || state.move || !state.canLeave) return state;
  return { ...state, status: 'won' };
}

/** Whether something kept on a device is a game of this kind that can be picked up. */
export function isPawnState(value: unknown): value is PawnState {
  if (typeof value !== 'object' || value === null) return false;
  const s = value as Partial<PawnState>;
  return typeof s.hearts === 'number' && typeof s.coins === 'number' && Array.isArray(s.used) && Array.isArray(s.taken)
    && typeof s.level === 'object' && s.level !== null && Array.isArray(s.level.things) && typeof s.at === 'object' && s.at !== null
    && (s.status === 'playing' || s.status === 'won' || s.status === 'lost');
}

/** Whether a file describes a sheet that can be played. */
export function isPawnLevel(value: unknown): value is PawnLevel {
  if (typeof value !== 'object' || value === null) return false;
  const l = value as Partial<PawnLevel>;
  return typeof l.id === 'string' && typeof l.name === 'string' && typeof l.size === 'number' && typeof l.hearts === 'number'
    && typeof l.coins === 'number' && typeof l.start === 'object' && l.start !== null && Array.isArray(l.things);
}
