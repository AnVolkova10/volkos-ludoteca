import type { Field, FieldType, Game, Option } from '../types/index.ts';

// «¿Qué jugamos?»: search by name and filters that combine. Everything runs on the device, over the whole collection.
// Extreme values are real (a game of 40.000 minutes, up to 100 players), so nothing here is a scale up to the maximum:
// players is "we are N" and time goes by steps.

/** "We have up to N minutes". `long` is what does not fit in the longest step. */
export const DURATION_STEPS = [15, 30, 45, 60, 90, 120] as const;
export type Duration = (typeof DURATION_STEPS)[number] | 'long';

/** Complexity goes by halves from 1 to 5. Easy up to 1.5, medium from 2 to 3, hard from 3.5. */
export type Weight = 'easy' | 'medium' | 'hard';

export interface Filters {
  query: string;
  /** We are N: the game takes N when min ≤ N ≤ max. */
  players: number | null;
  duration: Duration | null;
  weight: Weight | null;
  /** Any of these game types. */
  types: string[];
  /** Any of these player modes. */
  modes: string[];
  /** null: does not matter. */
  light: boolean | null;
  intense: boolean | null;
  /** «Más filtros»: what was asked of any other field of the collection, by the field's id. */
  more: Record<string, FieldPick>;
}

/**
 * What was asked of one field. `any`: the game has one of these (an option, or a text as it is written); '' among
 * them is "not loaded". `flag`: yes or no, and for a link, whether there is one. `min` and `max`: a number between
 * them, both included; a game without the number is left out.
 */
export interface FieldPick { type: FieldType; any?: string[]; flag?: boolean; min?: number | null; max?: number | null }

/** The choice that stands for "not loaded": empty is an answer of its own, different from `-` («looked for, none»). */
export const NOT_LOADED = '';

export const NO_FILTERS: Filters = { query: '', players: null, duration: null, weight: null, types: [], modes: [], light: null, intense: null, more: {} };

/** The fields «Más filtros» leaves out: the ones the panel already asks about above, and what does not tell games apart to choose one. */
const NOT_ASKED = new Set(['minPlayers', 'maxPlayers', 'minutes', 'complexity', 'gameType', 'playerMode', 'light', 'intense', 'originalName', 'companionAppName', 'boxLong', 'boxDeep', 'boxThick', 'boxColor', 'boxAccent']);

/** The fields of the collection that «Más filtros» offers, in the collection's order. */
export const askable = (fields: Field[]): Field[] => fields.filter(field => field.active && !NOT_ASKED.has(field.id));

/** Whether a pick asks for anything. */
export function asks(pick: FieldPick | undefined): boolean {
  return pick !== undefined && ((pick.any?.length ?? 0) > 0 || pick.flag !== undefined || (pick.min ?? null) !== null || (pick.max ?? null) !== null);
}

/** Whether a link field holds a link: `-` is «looked for, there is none». */
const hasLink = (value: string) => value !== '' && value !== '-';

/** Whether a game is what was asked of one of its fields. */
export function fits(game: Game, field: string, pick: FieldPick): boolean {
  if (!asks(pick)) return true;
  if (pick.type === 'check') return pick.flag === undefined || flagOf(game, field) === pick.flag;
  if (pick.type === 'link') return pick.flag === undefined || hasLink(textOf(game, field).trim()) === pick.flag;
  if (pick.type === 'number') {
    const value = numberOf(game, field);
    if (value === null) return false;
    return ((pick.min ?? null) === null || value >= (pick.min as number)) && ((pick.max ?? null) === null || value <= (pick.max as number));
  }
  const any = pick.any ?? [];
  if (pick.type === 'multi') { const list = listOf(game, field); return any.some(value => (value === NOT_LOADED ? list.length === 0 : list.includes(value))); }
  return any.includes(textOf(game, field).trim());
}

export interface Choice { value: string; count: number; color: string; option?: Option }

/**
 * What can be chosen for a field, with how many games of the collection have each: for a field of options, its
 * options in their order (the ones no game has too); for a text (who has the game, who made it), what is written in
 * the games, the most frequent first. Last, «not loaded», when some game has nothing there.
 */
export function choicesOf(games: Game[], field: Field, options: Option[]): Choice[] {
  const active = games.filter(game => game.active);
  const counts = new Map<string, number>();
  for (const game of active) {
    const values = field.type === 'multi' ? listOf(game, field.id) : [textOf(game, field.id).trim()];
    for (const value of values.length > 0 ? values : [NOT_LOADED]) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const empty = counts.get(NOT_LOADED) ?? 0;
  const known: Choice[] = field.type === 'text'
    ? [...counts.entries()].filter(([value]) => value !== NOT_LOADED).sort((a, b) => b[1] - a[1] || fold(a[0]).localeCompare(fold(b[0]), 'es')).map(([value, count]) => ({ value, count, color: 'default' }))
    : options.map(option => ({ value: option.label, count: counts.get(option.label) ?? 0, color: option.color, option }));
  return empty > 0 ? [...known, { value: NOT_LOADED, count: empty, color: 'default' }] : known;
}

export const MAX_PLAYERS_ASKED = 12;

export const numberOf = (game: Game, field: string): number | null => {
  const value = game.values[field];
  return typeof value === 'number' ? value : null;
};
export const listOf = (game: Game, field: string): string[] => {
  const value = game.values[field];
  return Array.isArray(value) ? value : [];
};
export const flagOf = (game: Game, field: string): boolean => game.values[field] === true;
export const textOf = (game: Game, field: string): string => {
  const value = game.values[field];
  return typeof value === 'string' ? value : '';
};

/** Lower case and without accents, for searching only. What is shown is never transformed. */
export function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function weightOf(complexity: number | null): Weight | null {
  if (complexity === null) return null;
  return complexity <= 1.5 ? 'easy' : complexity <= 3 ? 'medium' : 'hard';
}

function fitsDuration(minutes: number | null, duration: Duration): boolean {
  if (minutes === null) return false;
  const longest = DURATION_STEPS[DURATION_STEPS.length - 1];
  return duration === 'long' ? minutes > longest : minutes <= duration;
}

export function matches(game: Game, filters: Filters): boolean {
  const query = fold(filters.query);
  if (query && !fold(`${game.name} ${textOf(game, 'originalName')}`).includes(query)) return false;

  if (filters.players !== null) {
    const min = numberOf(game, 'minPlayers');
    const max = numberOf(game, 'maxPlayers');
    if (min === null || max === null || filters.players < min || filters.players > max) return false;
  }
  if (filters.duration !== null && !fitsDuration(numberOf(game, 'minutes'), filters.duration)) return false;
  if (filters.weight !== null && weightOf(numberOf(game, 'complexity')) !== filters.weight) return false;
  if (filters.types.length > 0 && !listOf(game, 'gameType').some(type => filters.types.includes(type))) return false;
  if (filters.modes.length > 0 && !listOf(game, 'playerMode').some(mode => filters.modes.includes(mode))) return false;
  if (filters.light !== null && flagOf(game, 'light') !== filters.light) return false;
  if (filters.intense !== null && flagOf(game, 'intense') !== filters.intense) return false;
  for (const [field, pick] of Object.entries(filters.more ?? {})) if (!fits(game, field, pick)) return false;
  return true;
}

export function filterGames(games: Game[], filters: Filters): Game[] {
  return games.filter(game => game.active && matches(game, filters));
}

/** What was archived, for whoever edits: the search still narrows it, the other filters do not apply. */
export function archivedGames(games: Game[], query: string): Game[] {
  return games.filter(game => !game.active && matches(game, { ...NO_FILTERS, query }));
}

/** How many filters are on, without counting the search. */
export function activeFilters(filters: Filters): number {
  return [filters.players !== null, filters.duration !== null, filters.weight !== null, filters.types.length > 0, filters.modes.length > 0, filters.light !== null, filters.intense !== null, ...Object.values(filters.more ?? {}).map(asks)]
    .filter(Boolean).length;
}

export type SortKey = 'number' | 'name' | 'score' | 'replay' | 'minutes' | 'complexity';

const SORT_FIELD: Partial<Record<SortKey, string>> = { score: 'score', replay: 'replay', minutes: 'minutes', complexity: 'complexity' };
/** Best first for the personal notes; shortest and lightest first for the rest. */
const DESCENDING: SortKey[] = ['score', 'replay'];

/** A game without the value goes last, whatever the direction: empty is "not loaded", not the lowest. */
export function sortGames(games: Game[], key: SortKey): Game[] {
  const sorted = [...games];
  if (key === 'number') return sorted.sort((a, b) => a.id - b.id);
  if (key === 'name') return sorted.sort((a, b) => fold(a.name).localeCompare(fold(b.name), 'es') || a.id - b.id);
  const field = SORT_FIELD[key] ?? key;
  const direction = DESCENDING.includes(key) ? -1 : 1;
  return sorted.sort((a, b) => {
    const left = numberOf(a, field);
    const right = numberOf(b, field);
    if (left === null || right === null) return left === right ? a.id - b.id : left === null ? 1 : -1;
    return (left - right) * direction || a.id - b.id;
  });
}

export function pickRandom(games: Game[], random: () => number = Math.random): Game | null {
  return games.length === 0 ? null : games[Math.min(games.length - 1, Math.floor(random() * games.length))];
}
