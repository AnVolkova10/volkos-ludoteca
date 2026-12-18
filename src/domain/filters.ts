import type { Game } from '../types/index.ts';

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
}

export const NO_FILTERS: Filters = { query: '', players: null, duration: null, weight: null, types: [], modes: [], light: null, intense: null };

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
  return [filters.players !== null, filters.duration !== null, filters.weight !== null, filters.types.length > 0, filters.modes.length > 0, filters.light !== null, filters.intense !== null]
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
