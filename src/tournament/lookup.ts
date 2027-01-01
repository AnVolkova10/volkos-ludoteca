import { useMemo } from 'react';
import { NO_TOURNAMENT, type GameEvent, type Person, type Tournament } from '@/domain/tournament';
import { useT } from '@/i18n';
import { useCollection } from '@/store/useCollection';
import { useTournament } from '@/store/useTournament';
import type { Game } from '@/types';

// What every screen of the tournament needs to turn an id into something to read: a person's name and colour, a
// game's name and sign, an edition's name.

const NO_GAMES: Game[] = [];

export interface Lookup {
  tournament: Tournament;
  /** A person's name, or «Someone» for an id nobody has. */
  nameOf: (person: string) => string;
  person: (id: string) => Person | undefined;
  /** The colour someone wears: the one of the edition when they are in it, their own otherwise. */
  colorOf: (person: string, event?: GameEvent | null) => string;
  game: (id: number) => Game | undefined;
  gameName: (id: number) => string;
  event: (id: string) => GameEvent | undefined;
  /** The games of the collection that are on the shelf, by name: what a play or an edition can choose from. */
  shelf: Game[];
}

export function useLookup(): Lookup {
  const t = useT().tournament;
  const tournament = useTournament(state => state.tournament) ?? NO_TOURNAMENT;
  const games = useCollection(state => state.collection?.games) ?? NO_GAMES;
  return useMemo(() => {
    const people = new Map(tournament.people.map(person => [person.id, person]));
    const byId = new Map(games.map(game => [game.id, game]));
    const events = new Map(tournament.events.map(event => [event.id, event]));
    return {
      tournament,
      nameOf: id => people.get(id)?.name ?? t.unknownPerson,
      person: id => people.get(id),
      colorOf: (id, event) => event?.seats.find(seat => seat.person === id)?.color ?? people.get(id)?.color ?? 'gray',
      game: id => byId.get(id),
      gameName: id => byId.get(id)?.name ?? t.unknownGame(id),
      event: id => events.get(id),
      shelf: games.filter(game => game.active).sort((a, b) => a.name.localeCompare(b.name)),
    };
  }, [tournament, games, t]);
}

/** Why a save was not kept, in words: what the dictionary says for the backend's code, and the backend's own detail. */
export function useProblemText(): string {
  const t = useT().tournament;
  const problem = useTournament(state => state.problem);
  if (!problem) return '';
  const unanswered = ['network_error', 'request_timeout', 'http_error', 'invalid_json', 'invalid_response', 'busy', 'internal_error'].includes(problem.code);
  const known = t.problems[unanswered ? 'unanswered' : problem.code];
  // What the dictionary does not know, the backend explains itself, in Spanish: it names the value that did not fit.
  return known ?? [t.problems.other, problem.message].filter(Boolean).join(' ');
}
