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

/** What the totals are asked to look at: the editions of one year, the games of one discipline, or both. Nothing: all of it. */
export interface Only { year?: string; discipline?: string }

const disciplineIn = (tournament: Tournament, play: Play): string => tournament.events.find(event => event.id === play.eventId)?.games.find(game => game.gameId === play.gameId)?.discipline ?? '';

/** The plays of tournaments that are looked at, from the first to the last. */
function scoped(tournament: Tournament, only: Only): Play[] {
  const events = new Map(tournament.events.map(event => [event.id, event]));
  return tournamentPlays(tournament).filter(play =>
    (!only.year || events.get(play.eventId)?.date.slice(0, 4) === only.year) && (!only.discipline || disciplineIn(tournament, play) === only.discipline));
}

/** The years there are editions with plays of, the newest first; and the disciplines that were played, in their order. */
export function scopes(tournament: Tournament): { years: string[]; disciplines: string[] } {
  const plays = tournamentPlays(tournament);
  const events = new Map(tournament.events.map(event => [event.id, event]));
  const years = [...new Set(plays.map(play => events.get(play.eventId)?.date.slice(0, 4) ?? ''))].filter(Boolean).sort().reverse();
  const found = new Set(plays.map(play => disciplineIn(tournament, play)));
  return { years, disciplines: DISCIPLINES.map(discipline => discipline.key as string).filter(key => found.has(key)) };
}

/**
 * The tournaments as one: every play of every edition (a loose play is not of a tournament, and does not count).
 * `hidden`: people left out of everything. The others keep their own points and places as they were: nobody moves
 * up because someone is not shown.
 */
export function totals(tournament: Tournament, hidden: string[] = [], only: Only = {}): Totals {
  const shown = (person: string) => !hidden.includes(person);
  const plays = scoped(tournament, only);
  const editions = tournament.events.filter(event => event.active && plays.some(play => play.eventId === event.id))
    .sort((a, b) => (a.date === b.date ? idNumber(a.id) - idNumber(b.id) : a.date < b.date ? -1 : 1));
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
    // An edition is won whole: looking at one discipline only, nobody won it.
    if (!event.closed || only.discipline) continue;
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
    for (const play of plays.filter(one => one.eventId === event.id)) for (const result of play.results) if (running.has(result.person)) running.set(result.person, (running.get(result.person) as number) + (result.points ?? 0));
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

// ---- More of an edition -------------------------------------------------------------------------------------------

export interface EventExtras {
  /** For each person who played two games or more: the game they did best in, and the one they did worst in. */
  bestWorst: { person: string; best: Play; worst: Play | null }[];
  /** A discipline the edition had two games or more of: who took the most points in it. */
  disciplines: { key: string; people: string[]; points: number }[];
  /** Whoever's places were the closest together, over three games or more: the most regular. */
  steadiest: { people: string[]; spread: number } | null;
  /** A game won by someone who was third or lower in the table until then. */
  surprise: { person: string; play: Play; was: number } | null;
  /** By how much the edition was won: the first of the table over the second. 0 is a shared first place. */
  margin: { people: string[]; by: number } | null;
  /** Who was on the podium of every game they played, over three games or more with four players or more. */
  alwaysPodium: string[];
  /** Of the points each one could have taken (the first place of every game they played), how many they took, from 0 to 1. */
  taken: { person: string; share: number }[];
}

/** More that can be said of an edition from its plays. As `eventFacts`: what needs what was not there is empty. */
export function eventExtras(event: GameEvent, tournament: Tournament): EventExtras {
  const ordered = inOrder(event, tournament.plays);
  const table = standings(event, tournament.plays).filter(row => row.played > 0);
  const of = (person: string) => ordered.flatMap(play => { const result = play.results.find(one => one.person === person); return result ? [{ play, result }] : []; });

  const bestWorst = table.flatMap(row => {
    const games = of(row.person);
    if (games.length < 2) return [];
    const byPlace = [...games].sort((a, b) => a.result.place - b.result.place || (b.result.points ?? 0) - (a.result.points ?? 0));
    const [best, worst] = [byPlace[0], byPlace[byPlace.length - 1]];
    return [{ person: row.person, best: best.play, worst: worst.result.place > best.result.place ? worst.play : null }];
  });

  const perDiscipline = new Map<string, { plays: number; points: Map<string, number> }>();
  for (const play of ordered) {
    const key = event.games.find(game => game.gameId === play.gameId)?.discipline ?? '';
    if (!DISCIPLINES.some(one => one.key === key)) continue;
    const found = perDiscipline.get(key) ?? { plays: 0, points: new Map<string, number>() };
    found.plays += 1;
    for (const result of play.results) found.points.set(result.person, (found.points.get(result.person) ?? 0) + (result.points ?? 0));
    perDiscipline.set(key, found);
  }
  const disciplines = DISCIPLINES.flatMap(({ key }) => {
    const found = perDiscipline.get(key);
    if (!found || found.plays < 2) return [];
    const top = Math.max(...found.points.values());
    return [{ key: key as string, people: [...found.points.entries()].filter(([, points]) => points === top).map(([person]) => person), points: Math.round(top * 100) / 100 }];
  });

  const spreads = table.flatMap(row => { const places = of(row.person).map(one => one.result.place); return places.length >= 3 ? [{ person: row.person, spread: Math.max(...places) - Math.min(...places) }] : []; });
  const tightest = spreads.length >= 2 ? Math.min(...spreads.map(one => one.spread)) : null;
  // Everyone as regular as everyone else is nobody in particular.
  const steadiest = tightest !== null && spreads.some(one => one.spread > tightest) ? { people: spreads.filter(one => one.spread === tightest).map(one => one.person), spread: tightest } : null;

  let surprise: EventExtras['surprise'] = null;
  const running = new Map(table.map(row => [row.person, 0]));
  ordered.forEach((play, step) => {
    if (step > 0) {
      const ranks = ranked(running);
      for (const winner of play.results.filter(result => result.place === 1)) {
        const was = ranks.get(winner.person);
        if (was !== undefined && was >= 3 && (!surprise || was > surprise.was)) surprise = { person: winner.person, play, was };
      }
    }
    for (const result of play.results) running.set(result.person, (running.get(result.person) ?? 0) + (result.points ?? 0));
  });

  const first = table.filter(row => row.rank === 1);
  const next = table.find(row => row.rank > 1);
  const margin = ordered.length > 0 && table.length >= 2 ? { people: first.map(row => row.person), by: first.length > 1 || !next ? 0 : Math.round((first[0].total - next.total) * 100) / 100 } : null;

  const alwaysPodium = table.filter(row => { const games = of(row.person); return games.length >= 3 && games.every(one => one.play.results.length >= 4 && one.result.place <= 3); }).map(row => row.person);

  const taken = table.flatMap(row => { const most = of(row.person).reduce((sum, one) => sum + one.play.results.length, 0); return most > 0 ? [{ person: row.person, share: Math.round((row.total / most) * 100) / 100 }] : []; });

  return { bestWorst, disciplines, steadiest, surprise, margin, alwaysPodium, taken };
}

// ---- More of all the tournaments -----------------------------------------------------------------------------------

export interface PersonCard {
  person: string;
  plays: number;
  /** Of the games they played, how many they won, from 0 to 1. */
  winRate: number;
  pointsPerEdition: number;
  /** The discipline they take the most points a game in. */
  discipline: { key: string; average: number; plays: number } | null;
  /** The game they end the highest in, on average. */
  game: { gameId: number; averagePlace: number; plays: number } | null;
  /** Who they end above the most, and who ends above them the most, among the ones they met twice or more. */
  beats: { person: string; above: number; below: number } | null;
  nemesis: { person: string; above: number; below: number } | null;
  /** The longest run of games in the first three places. */
  podiumRun: number;
  /** In three games or more, never in the last place. */
  neverLast: boolean;
}

export interface Story {
  /** The play with the least between its first and its second, ever; and the one won by the most. */
  closest: { play: Play; tied: boolean; first: number | null; second: number | null } | null;
  widest: { play: Play; first: number; second: number } | null;
  /** The most points anybody took in one edition. */
  bestEdition: { person: string; event: GameEvent; points: number } | null;
  /** The edition won by the least, and by how much. */
  tightestEdition: { event: GameEvent; by: number } | null;
}

export interface YearAwards {
  year: string;
  editions: number;
  /** The most points in the editions of the year. */
  champion: { people: string[]; points: number };
  mostWins: { people: string[]; wins: number } | null;
  /** The best average place, over three games or more. */
  steadiest: { people: string[]; place: number } | null;
  /** Who came to the most editions, when not everybody came to all. */
  mostPresent: { people: string[]; editions: number } | null;
}

/** Each person up close, from the plays that are looked at. Someone hidden has no card, and is nobody's rival. */
export function personCards(tournament: Tournament, hidden: string[] = [], only: Only = {}): PersonCard[] {
  const all = totals(tournament, hidden, only);
  const plays = scoped(tournament, only);
  return all.people.map(row => {
    const mine = plays.flatMap(play => { const result = play.results.find(one => one.person === row.person); return result ? [{ play, result }] : []; });
    const byKey = new Map<string, { points: number; plays: number }>();
    const byGame = new Map<number, number[]>();
    let run = 0; let podiumRun = 0; let last = 0;
    for (const { play, result } of mine) {
      const key = disciplineIn(tournament, play);
      if (DISCIPLINES.some(one => one.key === key)) { const found = byKey.get(key) ?? { points: 0, plays: 0 }; found.points += result.points ?? 0; found.plays += 1; byKey.set(key, found); }
      byGame.set(play.gameId, [...(byGame.get(play.gameId) ?? []), result.place]);
      if (result.place <= 3) { run += 1; podiumRun = Math.max(podiumRun, run); } else run = 0;
      if (play.results.length >= 3 && result.place === Math.max(...play.results.map(one => one.place))) last += 1;
    }
    const discipline = DISCIPLINES.flatMap(({ key }) => { const found = byKey.get(key); return found ? [{ key: key as string, average: Math.round((found.points / found.plays) * 100) / 100, plays: found.plays }] : []; }).sort((a, b) => b.average - a.average)[0] ?? null;
    const game = [...byGame.entries()].map(([gameId, places]) => ({ gameId, averagePlace: Math.round((places.reduce((sum, place) => sum + place, 0) / places.length) * 100) / 100, plays: places.length })).sort((a, b) => a.averagePlace - b.averagePlace || b.plays - a.plays || a.gameId - b.gameId)[0] ?? null;
    const rivals = all.rivalries.filter(pair => pair.met >= 2 && (pair.a === row.person || pair.b === row.person)).map(pair => (pair.a === row.person ? { person: pair.b, above: pair.aAbove, below: pair.bAbove } : { person: pair.a, above: pair.bAbove, below: pair.aAbove }));
    const beats = [...rivals].filter(rival => rival.above > rival.below).sort((a, b) => (b.above - b.below) - (a.above - a.below))[0] ?? null;
    const nemesis = [...rivals].filter(rival => rival.below > rival.above).sort((a, b) => (b.below - b.above) - (a.below - a.above))[0] ?? null;
    return {
      person: row.person,
      plays: row.plays,
      winRate: row.plays > 0 ? Math.round((row.wins / row.plays) * 100) / 100 : 0,
      pointsPerEdition: row.editions > 0 ? Math.round((row.points / row.editions) * 100) / 100 : 0,
      discipline: byKey.size >= 2 ? discipline : null,
      game: byGame.size >= 2 ? game : null,
      beats,
      nemesis,
      podiumRun,
      neverLast: mine.length >= 3 && last === 0,
    };
  });
}

/** The games and the editions to remember, among what is looked at and the people shown. */
export function story(tournament: Tournament, hidden: string[] = [], only: Only = {}): Story {
  const shown = (person: string) => !hidden.includes(person);
  const plays = scoped(tournament, only).map(play => ({ ...play, results: play.results.filter(result => shown(result.person)) })).filter(play => play.results.length >= 2);
  const margins = plays.flatMap(play => { const top = topTwo(play); return top ? [{ play, ...top, share: top.first === 0 ? 0 : Math.abs(top.first - top.second) / Math.abs(top.first) }] : []; });
  const shared = plays.find(play => play.results.filter(result => result.place === 1).length > 1);
  const tight = [...margins].sort((a, b) => a.share - b.share)[0];
  const closest = tight ? { play: tight.play, tied: tight.tied, first: tight.first, second: tight.second } : shared ? { play: shared, tied: true, first: null, second: null } : null;
  const clear = margins.filter(margin => !margin.tied).sort((a, b) => b.share - a.share)[0];
  const widest = clear && clear.play !== closest?.play ? { play: clear.play, first: clear.first, second: clear.second } : null;

  let bestEdition: Story['bestEdition'] = null;
  let tightestEdition: Story['tightestEdition'] = null;
  if (!only.discipline) {
    for (const event of tournament.events.filter(one => one.active && plays.some(play => play.eventId === one.id))) {
      const table = standings(event, tournament.plays).filter(row => row.played > 0 && shown(row.person));
      if (table[0] && (!bestEdition || table[0].total > bestEdition.points)) bestEdition = { person: table[0].person, event, points: table[0].total };
      if (event.closed && table.length >= 2) { const by = Math.round((table[0].total - table[1].total) * 100) / 100; if (!tightestEdition || by < tightestEdition.by) tightestEdition = { event, by }; }
    }
  }
  return { closest, widest, bestEdition, tightestEdition };
}

/** The year's awards, for each year that has editions with plays, the newest first. */
export function yearAwards(tournament: Tournament, hidden: string[] = []): YearAwards[] {
  return scopes(tournament).years.map(year => {
    const all = totals(tournament, hidden, { year });
    const top = <T>(rows: T[], value: (row: T) => number) => { const most = Math.max(...rows.map(value)); return rows.filter(row => value(row) === most); };
    const points = all.people.length > 0 ? top(all.people, row => row.points) : [];
    const wins = all.people.length > 0 ? top(all.people, row => row.wins) : [];
    const steady = all.people.filter(row => row.plays >= 3 && row.averagePlace !== null);
    const best = steady.length >= 2 ? Math.min(...steady.map(row => row.averagePlace as number)) : null;
    const present = all.people.length > 0 ? top(all.people, row => row.editions) : [];
    return {
      year,
      editions: all.editions.length,
      champion: { people: points.map(row => row.person), points: points[0]?.points ?? 0 },
      mostWins: wins[0] && wins[0].wins > 0 ? { people: wins.map(row => row.person), wins: wins[0].wins } : null,
      steadiest: best !== null ? { people: steady.filter(row => row.averagePlace === best).map(row => row.person), place: best } : null,
      mostPresent: present[0] && present.length < all.people.length ? { people: present.map(row => row.person), editions: present[0].editions } : null,
    };
  });
}
