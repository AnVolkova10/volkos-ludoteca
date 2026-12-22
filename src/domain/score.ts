// The scorekeeper: one device keeps the points of a game played at the table, round by round. Pure: the screen
// (src/screens/Scorer.tsx) only shows this and keeps it on the device.

/** What a scorekeeper knows about a game: how a round is entered, and to how many points it plays (null: the table says). */
export interface ScoredGame { key: string; title: string; entry: 'flip7' | 'torito'; target: number | null; freeTarget?: boolean }

export const SCORED_GAMES: Record<string, ScoredGame> = {
  // FLIP 7 (The Op, 2024): the game ends at the end of the round in which someone reaches 200.
  flip7: { key: 'flip7', title: 'FLIP 7', entry: 'flip7', target: 200 },
  // TORITO (Neptuno Games, 2025): only whoever takes the bull scores in a round, the value of the animal they
  // gathered; unless they held the scarecrow, and then nobody scores. Whoever is left without a bull takes the
  // scarecrow into the next round. It is played to 300; the table can play to less (Ángela, 22/12).
  torito: { key: 'torito', title: 'TORITO', entry: 'torito', target: 300, freeTarget: true },
};

/**
 * A game being scored: who plays, to how many points (null: no end), and the points of each round, by player.
 * `closers`: for the games that have one, who closed each round (in TORITO, who took the bull), or null.
 * `scarecrows`: in TORITO, who was left with the scarecrow in each round, or null when it was not noted.
 */
export interface Sheet { players: string[]; target: number | null; rounds: number[][]; closers?: (number | null)[]; scarecrows?: (number | null)[] }

export const emptySheet = (target: number | null): Sheet => ({ players: [], target, rounds: [] });

export function isSheet(value: unknown): value is Sheet {
  if (typeof value !== 'object' || value === null) return false;
  const { players, target, rounds } = value as Record<string, unknown>;
  return Array.isArray(players) && players.every(name => typeof name === 'string')
    && (target === null || (typeof target === 'number' && Number.isFinite(target)))
    && Array.isArray(rounds) && rounds.every(round => Array.isArray(round) && round.length === players.length && round.every(points => typeof points === 'number' && Number.isFinite(points)))
    && isClosers((value as Record<string, unknown>).closers, players.length)
    && isClosers((value as Record<string, unknown>).scarecrows, players.length);
}

const isClosers = (closers: unknown, seats: number): boolean =>
  closers === undefined || (Array.isArray(closers) && closers.every(seat => seat === null || (Number.isInteger(seat) && seat >= 0 && seat < seats)));

/** Who closed each round, one per round: a sheet kept before this was noted has nobody. */
export const closersOf = (sheet: Sheet): (number | null)[] => sheet.rounds.map((_, round) => sheet.closers?.[round] ?? null);

/** How many rounds each player closed. */
export const closes = (sheet: Sheet): number[] => sheet.players.map((_, seat) => closersOf(sheet).filter(closer => closer === seat).length);

/** Who was left with the scarecrow in each round, one per round. */
export const scarecrowsOf = (sheet: Sheet): (number | null)[] => sheet.rounds.map((_, round) => sheet.scarecrows?.[round] ?? null);

/** How many times each player was left with the scarecrow. */
export const scares = (sheet: Sheet): number[] => sheet.players.map((_, seat) => scarecrowsOf(sheet).filter(scared => scared === seat).length);

/** A round is added, with who closed it and who took the scarecrow; and the last one is taken back. The lists stay the same length. */
export const withRound = (sheet: Sheet, round: number[], closer: number | null = null, scarecrow: number | null = null): Sheet =>
  ({ ...sheet, rounds: [...sheet.rounds, round], closers: [...closersOf(sheet), closer], scarecrows: [...scarecrowsOf(sheet), scarecrow] });
export const withoutLastRound = (sheet: Sheet): Sheet =>
  ({ ...sheet, rounds: sheet.rounds.slice(0, -1), closers: closersOf(sheet).slice(0, -1), scarecrows: scarecrowsOf(sheet).slice(0, -1) });

// TORITO: six animals, each with the value printed on its cards. Whoever gathers nine of one takes the bull and
// scores that animal's value; nobody else scores in that round.
export const TORITO_ANIMALS = [
  { key: 'bull', points: 100 },
  { key: 'rabbit', points: 90 },
  { key: 'pig', points: 80 },
  { key: 'sheep', points: 70 },
  { key: 'cat', points: 60 },
  { key: 'mouse', points: 50 },
] as const;

/**
 * Who holds the scarecrow now: whoever was left with it in the last round, or null when that was not noted (and
 * before the first round). Whoever holds it and takes the bull scores nothing (Ángela, 22/12).
 */
export const toritoHolder = (sheet: Sheet): number | null => scarecrowsOf(sheet).at(-1) ?? null;

/** A TORITO round: the animal's points for whoever took the bull, and nothing for the rest. */
export const toritoRound = (seats: number, winner: number, points: number): number[] => Array.from({ length: seats }, (_, seat) => (seat === winner ? points : 0));

/** The animal a round was won with, by its points. */
export const toritoAnimal = (points: number) => TORITO_ANIMALS.find(animal => animal.points === points) ?? null;

export const totals = (sheet: Sheet): number[] => sheet.players.map((_, seat) => sheet.rounds.reduce((sum, round) => sum + round[seat], 0));

/** Who is ahead: the seats with the highest total. Nobody before the first round. */
export function leaders(sheet: Sheet): number[] {
  if (sheet.rounds.length === 0) return [];
  const points = totals(sheet);
  const best = Math.max(...points);
  return points.flatMap((total, seat) => (total === best ? [seat] : []));
}

/** The game is over when a round ends with someone at the target or beyond. Without a target it never ends by itself. */
export const isOver = (sheet: Sheet): boolean => sheet.target !== null && sheet.rounds.length > 0 && Math.max(...totals(sheet)) >= sheet.target;

// FLIP 7, by its rulebook: the number cards add up (0 to 12, no two alike: a repeated number is a bust); «x2»
// doubles that sum; the «+» cards are added after; seven different numbers give 15 more. A bust scores nothing.
export const FLIP7_NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const FLIP7_PLUS = [2, 4, 6, 8, 10];
export const FLIP7_BONUS = 15;
export interface Flip7Hand { numbers: number[]; plus: number[]; double: boolean; bust: boolean }
export const emptyHand = (): Flip7Hand => ({ numbers: [], plus: [], double: false, bust: false });

export function flip7Points(hand: Flip7Hand): number {
  if (hand.bust) return 0;
  const numbers = [...new Set(hand.numbers)].slice(0, 7);
  const sum = numbers.reduce((total, card) => total + card, 0);
  return sum * (hand.double ? 2 : 1) + hand.plus.reduce((total, card) => total + card, 0) + (numbers.length === 7 ? FLIP7_BONUS : 0);
}

/** A number card goes in or out of a hand. A hand holds seven at most: the seventh ends the player's round. */
export function toggleNumber(hand: Flip7Hand, card: number): Flip7Hand {
  if (hand.numbers.includes(card)) return { ...hand, numbers: hand.numbers.filter(other => other !== card) };
  return hand.numbers.length >= 7 ? hand : { ...hand, numbers: [...hand.numbers, card].sort((a, b) => a - b) };
}
