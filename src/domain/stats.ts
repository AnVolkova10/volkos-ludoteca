import { DISCIPLINES, idNumber, playsOfEvent, standings, type GameEvent, type Play, type Tournament } from './tournament.ts';

// What can be said of an edition, and of all the tournaments together, worked out from the plays that were kept.
// Nothing here is saved: correcting a play corrects every figure. Each fact says nothing (null, or an empty list)
// when what it needs was not noted: a play with places only has no margins, one play is not a comeback.

// ---- The order things happened in --------------------------------------------------------------------------------

const when = (play: Play) => `${play.date} ${play.addedAt} ${String(idNumber(play.id)).padStart(9, '0')}`;

/** The plays of an edition as they were played: in the order of its games, and for the same game, as they were loaded. */
export function inOrder(event: GameEvent, plays: Play[]): Play[] {
  const slot = (play: Play) => { const at = event.games.findIndex(game => game.gameId === play.gameId); return at === -1 ? event.games.length : at; };
  return [...playsOfEvent(plays, event.id)].sort((a, b) => slot(a) - slot(b) || (when(a) < when(b) ? -1 : 1));
}

/** Every play that counts for a tournament, of any edition, from the first to the last. */
function tournamentPlays(tournament: Tournament): Play[] {
  const events = new Map(tournament.events.filter(event => event.active).map(event => [event.id, event]));
  const ordered = [...events.values()].sort((a, b) => (a.date === b.date ? idNumber(a.id) - idNumber(b.id) : a.date < b.date ? -1 : 1));
  return ordered.flatMap(event => inOrder(event, tournament.plays));
}

const ranked = (totals: Map<string, number>): Map<string, number> => {
  const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  const ranks = new Map<string, number>();
  sorted.forEach(([person, total], index) => ranks.set(person, index > 0 && sorted[index - 1][1] === total ? ranks.get(sorted[index - 1][0]) as number : index + 1));
  return ranks;
};

// ---- An edition ---------------------------------------------------------------------------------------------------

export interface Progress {
  plays: Play[];
  /** Everyone in the edition's table, in its order. */
  people: string[];
  /** For each of them, their points after each play. */
  lines: Record<string, number[]>;
}

/** How an edition's table went: each person's points after each of its plays. */
export function progress(event: GameEvent, plays: Play[]): Progress {
  const ordered = inOrder(event, plays);
  const people = standings(event, plays).map(row => row.person);
  const lines: Record<string, number[]> = Object.fromEntries(people.map(person => [person, []]));
  const totals = new Map(people.map(person => [person, 0]));
  for (const play of ordered) {
    for (const result of play.results) totals.set(result.person, (totals.get(result.person) ?? 0) + (result.points ?? 0));
    for (const person of people) lines[person].push(totals.get(person) ?? 0);
  }
  return { plays: ordered, people, lines };
}

/** Which way a game's scores go in a play: the winner has the most, or the fewest. null when it cannot be told. */
function direction(play: Play): 'high' | 'low' | null {
  const scores = play.results.map(result => result.score).filter((score): score is number => score !== null);
  if (scores.length < 2 || scores.length !== play.results.length || Math.max(...scores) === Math.min(...scores)) return null;
  const winner = play.results.find(result => result.place === 1)?.score;
  return winner === Math.max(...scores) ? 'high' : winner === Math.min(...scores) ? 'low' : null;
}

/** The first and the second of a play by what they scored, when both were noted. */
function topTwo(play: Play): { first: number; second: number; tied: boolean } | null {
  const winners = play.results.filter(result => result.place === 1);
  if (winners.length > 1) return winners[0].score === null ? null : { first: winners[0].score, second: winners[0].score, tied: true };
  const next = [...play.results].filter(result => result.place > 1).sort((a, b) => a.place - b.place)[0];
  if (!winners[0] || !next || winners[0].score === null || next.score === null) return null;
  return { first: winners[0].score, second: next.score, tied: false };
}

export interface EventFacts {
  /** Who won each game, in the order they were played. */
  winners: { play: Play; people: string[] }[];
  /** Who won the most games, and how many of how many. Nobody when every game was won by someone else. */
  mostWins: { people: string[]; wins: number; of: number } | null;
  /** The play with the least between its first and its second: a tie for the first place, or the smallest gap noted. */
  closest: { play: Play; tied: boolean; first: number | null; second: number | null } | null;
  /** The play its winner won by the most, as a share of what the winner scored. */
  widest: { play: Play; first: number; second: number } | null;
  /** Who climbed the most places from the table after the first play to the final one. */
  comeback: { person: string; from: number; to: number } | null;
  /** Someone led from the first play to the last; or how many times the first place changed hands. */
  lead: { wire: string } | { changes: number } | null;
  /** Each person's average place, the best first. */
  averagePlace: { person: string; place: number; plays: number }[];
  /** Plays of this edition whose winner scored better than anyone had in that game before. */
  records: { play: Play; person: string; score: number; before: number }[];
  /** Against the edition before it: where each person who was in both ended then and now. */
  versus: { previous: GameEvent; moves: { person: string; from: number; to: number }[] } | null;
}

/** Everything that can be said of an edition from its plays, and from the plays and editions before it. */
export function eventFacts(event: GameEvent, tournament: Tournament): EventFacts {
  const plays = tournament.plays;
  const ordered = inOrder(event, plays);
  const winners = ordered.map(play => ({ play, people: play.results.filter(result => result.place === 1).map(result => result.person) }));

  const wins = new Map<string, number>();
  for (const { people } of winners) for (const person of people) wins.set(person, (wins.get(person) ?? 0) + 1);
  const most = Math.max(0, ...wins.values());
  const mostWins = ordered.length >= 2 && most >= 2 ? { people: [...wins.entries()].filter(([, count]) => count === most).map(([person]) => person), wins: most, of: ordered.length } : null;

  const margins = ordered.flatMap(play => { const top = topTwo(play); return top ? [{ play, ...top, gap: Math.abs(top.first - top.second), share: top.first === 0 ? 0 : Math.abs(top.first - top.second) / Math.abs(top.first) }] : []; });
  const sharedFirst = ordered.find(play => play.results.filter(result => result.place === 1).length > 1);
  const tightest = [...margins].sort((a, b) => a.share - b.share)[0];
  const closest = sharedFirst && !(tightest && tightest.tied)
    ? { play: sharedFirst, tied: true, first: null, second: null }
    : tightest && ordered.length >= 2 ? { play: tightest.play, tied: tightest.tied, first: tightest.first, second: tightest.second } : null;
  const clear = margins.filter(margin => !margin.tied).sort((a, b) => b.share - a.share)[0];
  const widest = clear && ordered.length >= 2 && clear.play !== closest?.play ? { play: clear.play, first: clear.first, second: clear.second } : null;

  const { people, lines } = progress(event, plays);
  const rankAfter = (step: number) => ranked(new Map(people.map(person => [person, lines[person][step]])));
  let comeback: EventFacts['comeback'] = null;
  let lead: EventFacts['lead'] = null;
  if (ordered.length >= 2) {
    const [start, end] = [rankAfter(0), rankAfter(ordered.length - 1)];
    const climbs = people.map(person => ({ person, from: start.get(person) as number, to: end.get(person) as number })).filter(climb => climb.from - climb.to >= 1).sort((a, b) => (b.from - b.to) - (a.from - a.to));
    // Two who climbed the same are not one comeback.
    if (climbs[0] && (!climbs[1] || climbs[1].from - climbs[1].to < climbs[0].from - climbs[0].to)) comeback = climbs[0];
    const leaders = ordered.map((_, step) => { const ranks = rankAfter(step); return people.filter(person => ranks.get(person) === 1); });
    const alone = leaders.every(names => names.length === 1);
    if (alone && leaders.every(names => names[0] === leaders[0][0])) lead = { wire: leaders[0][0] };
    else if (alone) lead = { changes: leaders.filter((names, step) => step > 0 && names[0] !== leaders[step - 1][0]).length };
  }

  const places = new Map<string, number[]>();
  for (const play of ordered) for (const result of play.results) places.set(result.person, [...(places.get(result.person) ?? []), result.place]);
  const averagePlace = [...places.entries()].map(([person, list]) => ({ person, place: Math.round((list.reduce((sum, place) => sum + place, 0) / list.length) * 100) / 100, plays: list.length })).sort((a, b) => a.place - b.place);

  const records = ordered.flatMap(play => {
    const way = direction(play);
    const winner = play.results.find(result => result.place === 1);
    if (!way || !winner || winner.score === null || play.results.filter(result => result.place === 1).length > 1) return [];
    const earlier = plays.filter(other => other.active && other.gameId === play.gameId && other.id !== play.id && when(other) < when(play) && direction(other) === way)
      .flatMap(other => other.results.filter(result => result.place === 1 && result.score !== null).map(result => result.score as number));
    if (earlier.length === 0) return [];
    const best = way === 'high' ? Math.max(...earlier) : Math.min(...earlier);
    return (way === 'high' ? winner.score > best : winner.score < best) ? [{ play, person: winner.person, score: winner.score, before: best }] : [];
  });

  const before = tournament.events.filter(other => other.active && other.id !== event.id && (other.date < event.date || (other.date === event.date && idNumber(other.id) < idNumber(event.id))))
    .sort((a, b) => (a.date === b.date ? idNumber(b.id) - idNumber(a.id) : a.date < b.date ? 1 : -1))[0];
  let versus: EventFacts['versus'] = null;
  if (before && ordered.length > 0 && playsOfEvent(plays, before.id).length > 0) {
    const [then, now] = [new Map(standings(before, plays).map(row => [row.person, row.rank])), new Map(standings(event, plays).map(row => [row.person, row.rank]))];
    const moves = [...now.keys()].filter(person => then.has(person)).map(person => ({ person, from: then.get(person) as number, to: now.get(person) as number }));
    if (moves.length > 0) versus = { previous: before, moves };
  }

  return { winners, mostWins, closest, widest, comeback, lead, averagePlace, records, versus };
}

// ---- All the tournaments together --------------------------------------------------------------------------------

export interface PersonTotals {
  person: string;
  /** Editions they played a game of, and editions they ended first in (closed ones only: an open one is not won yet). */
  editions: number;
  editionsWon: number;
  points: number;
  plays: number;
  wins: number;
  /** How many times they ended first, second and third in a game. */
  podiums: [number, number, number];
  averagePlace: number | null;
  /** The longest run of games won one after another, among the ones they played. */
  streak: number;
  /** Their points in the games of each discipline. */
  byDiscipline: Record<string, number>;
}

export interface Totals {
  editions: GameEvent[];
  people: PersonTotals[];
  /** Each discipline that was played: who has the most points in it. */
  disciplines: { key: string; people: string[]; points: number; plays: number }[];
  /** The best score noted in each game, by whom and in which play. Games told apart by which way their scores go. */
  records: { gameId: number; people: string[]; score: number; play: Play }[];
  /** The games played the most in tournaments. */
  mostPlayed: { gameId: number; plays: number }[];
  /** Every two people who met: how many games each ended above the other in. */
  rivalries: { a: string; b: string; aAbove: number; bAbove: number; met: number }[];
  /** Each person's points after each edition, in the order of `editions`. */
  lines: Record<string, number[]>;
}

/**
 * The tournaments as one: every play of every edition (a loose play is not of a tournament, and does not count).
 * `hidden`: people left out of everything. The others keep their own points and places as they were: nobody moves
 * up because someone is not shown.
 */
export function totals(tournament: Tournament, hidden: string[] = []): Totals {
  const shown = (person: string) => !hidden.includes(person);
  const editions = tournament.events.filter(event => event.active && playsOfEvent(tournament.plays, event.id).length > 0)
    .sort((a, b) => (a.date === b.date ? idNumber(a.id) - idNumber(b.id) : a.date < b.date ? -1 : 1));
  const plays = tournamentPlays(tournament);
  const eventOf = new Map(editions.map(event => [event.id, event]));

  const rows = new Map<string, PersonTotals & { places: number[]; run: number; seen: Set<string> }>();
  const row = (person: string) => {
    if (!rows.has(person)) rows.set(person, { person, editions: 0, editionsWon: 0, points: 0, plays: 0, wins: 0, podiums: [0, 0, 0], averagePlace: null, streak: 0, byDiscipline: {}, places: [], run: 0, seen: new Set() });
    return rows.get(person) as PersonTotals & { places: number[]; run: number; seen: Set<string> };
  };
  const byDiscipline = new Map<string, { plays: number; points: Map<string, number> }>();
  const played = new Map<number, number>();
  const pairs = new Map<string, { a: string; b: string; aAbove: number; bAbove: number; met: number }>();
  const best = new Map<string, { gameId: number; people: string[]; score: number; play: Play; way: 'high' | 'low' }>();

  for (const play of plays) {
    const event = eventOf.get(play.eventId);
    if (!event) continue;
    played.set(play.gameId, (played.get(play.gameId) ?? 0) + 1);
    const discipline = event.games.find(game => game.gameId === play.gameId)?.discipline ?? '';
    const known = DISCIPLINES.some(one => one.key === discipline);
    if (known && !byDiscipline.has(discipline)) byDiscipline.set(discipline, { plays: 0, points: new Map() });
    if (known) (byDiscipline.get(discipline) as { plays: number }).plays += 1;
    const results = play.results.filter(result => shown(result.person));
    for (const result of results) {
      const person = row(result.person);
      person.seen.add(event.id);
      person.points += result.points ?? 0;
      person.plays += 1;
      person.places.push(result.place);
      if (result.place === 1) { person.wins += 1; person.run += 1; person.streak = Math.max(person.streak, person.run); } else person.run = 0;
      if (result.place >= 1 && result.place <= 3) person.podiums[result.place - 1] += 1;
      if (known) {
        person.byDiscipline[discipline] = (person.byDiscipline[discipline] ?? 0) + (result.points ?? 0);
        const points = (byDiscipline.get(discipline) as { points: Map<string, number> }).points;
        points.set(result.person, (points.get(result.person) ?? 0) + (result.points ?? 0));
      }
    }
    for (let i = 0; i < results.length; i += 1) {
      for (let j = i + 1; j < results.length; j += 1) {
        const [a, b] = results[i].person < results[j].person ? [results[i], results[j]] : [results[j], results[i]];
        const key = `${a.person} ${b.person}`;
        const pair = pairs.get(key) ?? { a: a.person, b: b.person, aAbove: 0, bAbove: 0, met: 0 };
        pair.met += 1;
        if (a.place < b.place) pair.aAbove += 1; else if (b.place < a.place) pair.bAbove += 1;
        pairs.set(key, pair);
      }
    }
    const way = direction(play);
    if (way) {
      // The best score among the people shown, whoever won the play; and everyone who made it, that time or another.
      const scores = results.filter(result => result.score !== null);
      const top = scores.length === 0 ? null : (way === 'high' ? Math.max : Math.min)(...scores.map(result => result.score as number));
      const key = `${play.gameId} ${way}`;
      const held = best.get(key);
      if (top !== null) {
        const makers = scores.filter(result => result.score === top).map(result => result.person);
        if (!held || (way === 'high' ? top > held.score : top < held.score)) best.set(key, { gameId: play.gameId, people: makers, score: top, play, way });
        else if (top === held.score) held.people = [...new Set([...held.people, ...makers])];
      }
    }
  }

  for (const event of editions) {
    if (!event.closed) continue;
    for (const standing of standings(event, tournament.plays)) if (standing.rank === 1 && standing.played > 0 && shown(standing.person)) row(standing.person).editionsWon += 1;
  }

  const people: PersonTotals[] = [...rows.values()].map(kept => ({
    person: kept.person,
    editions: kept.seen.size,
    editionsWon: kept.editionsWon,
    points: Math.round(kept.points * 100) / 100,
    plays: kept.plays,
    wins: kept.wins,
    podiums: kept.podiums,
    averagePlace: kept.places.length > 0 ? Math.round((kept.places.reduce((sum, place) => sum + place, 0) / kept.places.length) * 100) / 100 : null,
    streak: kept.streak,
    byDiscipline: kept.byDiscipline,
  })).sort((a, b) => b.points - a.points || b.wins - a.wins || idNumber(a.person) - idNumber(b.person));

  const lines: Record<string, number[]> = Object.fromEntries(people.map(person => [person.person, []]));
  const running = new Map(people.map(person => [person.person, 0]));
  for (const event of editions) {
    for (const play of playsOfEvent(tournament.plays, event.id)) for (const result of play.results) if (running.has(result.person)) running.set(result.person, (running.get(result.person) as number) + (result.points ?? 0));
    for (const person of people) lines[person.person].push(Math.round((running.get(person.person) as number) * 100) / 100);
  }

  const disciplines = DISCIPLINES.flatMap(({ key }) => {
    const found = byDiscipline.get(key);
    if (!found || found.points.size === 0) return [];
    const top = Math.max(...found.points.values());
    return [{ key, people: [...found.points.entries()].filter(([, points]) => points === top).map(([person]) => person), points: Math.round(top * 100) / 100, plays: found.plays }];
  });

  return {
    editions,
    people,
    disciplines,
    // One record a game: when a game was scored both ways, the way it was played the most last.
    records: [...best.values()].sort((a, b) => a.gameId - b.gameId).filter((record, index, all) => all.findIndex(other => other.gameId === record.gameId) === index).map(record => ({ gameId: record.gameId, people: record.people, score: record.score, play: record.play })),
    mostPlayed: [...played.entries()].map(([gameId, count]) => ({ gameId, plays: count })).sort((a, b) => b.plays - a.plays || a.gameId - b.gameId),
    rivalries: [...pairs.values()].sort((a, b) => b.met - a.met || Math.abs(b.aAbove - b.bAbove) - Math.abs(a.aAbove - a.bAbove)),
    lines,
  };
}
