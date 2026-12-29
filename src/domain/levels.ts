// The level counter (#/niveles): what a player of a dungeon card game keeps count of. The level, the bonus of the
// gear on the table, and the two added up, which is the strength they fight with. One phone each, and no card of the
// game in it: it replaces the tokens, not the game.
//
// The rules of the game it was made for, as far as a counter needs them. They were written from memory and are to be
// checked against the rulebook (docs/NIVELES.md). What a table plays differently is changed here.
export const LEVEL_RULES = {
  /** Everyone starts here, and nothing takes a player below it. */
  startLevel: 1,
  /** Reaching it wins the game. */
  winLevel: 10,
  /** Dying takes the gear away and leaves the level. */
  deathKeepsLevel: true,
  /** In a fight one other player may help, and their strength is added to the fighter's. */
  helpers: 1,
} as const;

/** A guard against a stray finger, not a rule of the game. A bonus below zero is not counted here. */
export const GEAR_LIMIT = 99;

/** Some cards read the player's gender, and a curse can change it: at the table it is the colour of the token. */
export type Gender = 'female' | 'male';
export interface Counter { level: number; gear: number; gender: Gender }

const whole = (value: unknown, from: number, to: number): value is number => typeof value === 'number' && Number.isInteger(value) && value >= from && value <= to;
const clamp = (value: number, from: number, to: number) => Math.min(to, Math.max(from, value));

export function newCounter(gender: Gender = 'female'): Counter {
  return { level: LEVEL_RULES.startLevel, gear: 0, gender };
}

export function isCounter(value: unknown): value is Counter {
  if (typeof value !== 'object' || value === null) return false;
  const { level, gear, gender } = value as Record<string, unknown>;
  return whole(level, LEVEL_RULES.startLevel, LEVEL_RULES.winLevel) && whole(gear, 0, GEAR_LIMIT) && (gender === 'female' || gender === 'male');
}

/** What the player fights with: the level and the gear, added up. */
export function strengthOf(counter: Counter): number {
  return counter.level + counter.gear;
}

export function withLevel(counter: Counter, by: number): Counter {
  return { ...counter, level: clamp(counter.level + by, LEVEL_RULES.startLevel, LEVEL_RULES.winLevel) };
}

export function withGear(counter: Counter, by: number): Counter {
  return { ...counter, gear: clamp(counter.gear + by, 0, GEAR_LIMIT) };
}

export function withOtherGender(counter: Counter): Counter {
  return { ...counter, gender: counter.gender === 'female' ? 'male' : 'female' };
}

/** The player died: the gear is gone, the level stays. */
export function afterDeath(counter: Counter): Counter {
  return { ...counter, gear: 0, level: LEVEL_RULES.deathKeepsLevel ? counter.level : LEVEL_RULES.startLevel };
}

export function hasWon(counter: Counter): boolean {
  return counter.level >= LEVEL_RULES.winLevel;
}

/** A new game for the same player: back to the start, as the same gender. */
export function startedOver(counter: Counter): Counter {
  return newCounter(counter.gender);
}
