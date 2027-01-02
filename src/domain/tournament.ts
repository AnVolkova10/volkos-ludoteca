// The tournament: people, editions and plays. A play is the unit of everything: it says which game, when, who
// played and how each one did. With that alone a game has a history. A play that names an edition also counts for
// that edition's table, which is never stored: it is worked out from the plays, so correcting a play corrects it.
// Pure: the backend keeps the rows (apps-script/Tournament.gs) and the screens only show this.

/**
 * Someone who plays. The id (P1, P2…) never changes and is never used again; the name can be corrected. `color2` is
 * the colour they take when theirs is not in the game or someone else has it; '' when they have none.
 */
export interface Person { id: string; name: string; color: string; color2: string; active: boolean }
/** Someone in an edition, with the colour they wear in it. */
export interface Seat { person: string; color: string }
/** A game of an edition, in the order it is played, with the discipline it stands for ('' when none). */
export interface Slot { gameId: number; discipline: string }
/** An edition of the tournament. Its id is its number: T1, T2… It is chosen when the edition is made, and stays. */
export interface GameEvent { id: string; name: string; date: string; seats: Seat[]; games: Slot[]; closed: boolean; active: boolean }
/**
 * How one person did in a play. `score` is what the game itself counts, null when it was not noted (never 0).
 * `points` are the tournament's, null in a play that belongs to no edition.
 */
export interface Result { person: string; score: number | null; place: number; points: number | null }
/** `sheet`: what happened inside the play, line by line, as `detailText` writes it; '' when it was not noted. */
export interface Play { id: string; gameId: number; date: string; eventId: string; results: Result[]; note: string; source: string; sheet: string; active: boolean; addedAt: string }
/** `ready`: the spreadsheet has the three tabs. Without them there is nothing to read and nowhere to save. */
export interface Tournament { ready: boolean; people: Person[]; events: GameEvent[]; plays: Play[] }

export const NO_TOURNAMENT: Tournament = { ready: false, people: [], events: [], plays: [] };

/**
 * The colours a person can wear: the ones the pieces of a game come in, and no shade of them (a light blue piece is
 * blue). The backend takes these and no other: a test holds the two lists together.
 */
export const PERSON_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'black', 'white', 'gray'] as const;
/** The disciplines (docs/TORNEO.md; ten since 2/1/2027), in their order. Their names are in the dictionaries. */
export const DISCIPLINES = [
  { key: 'dexterity', sign: '⚡' },
  { key: 'strategy', sign: '♟️' },
  { key: 'tactics', sign: '🧩' },
  { key: 'risk', sign: '🎲' },
  { key: 'wit', sign: '💬' },
  // Added on 2/1/2027, when Ángela looked for where HUES AND CUES goes: «veo que falta creatividad».
  { key: 'creativity', sign: '🎨' },
  { key: 'knowledge', sign: '📚' },
  { key: 'logic', sign: '📐' },
  { key: 'social', sign: '🎭' },
  { key: 'memory', sign: '🧠' },
] as const;
export const disciplineOf = (key: string) => DISCIPLINES.find(discipline => discipline.key === key) ?? null;

export const NAME_LENGTH = 24;
export const EVENT_NAME_LENGTH = 60;
export const NOTE_LENGTH = 300;

/** A name as it is kept: single spaces, no more than it may be long. */
export const cleanName = (name: string, length = NAME_LENGTH): string => name.replace(/\s+/g, ' ').trim().slice(0, length);

/** A name without what makes two spellings of it differ: capitals, accents and spaces. */
export const plainName = (name: string): string => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * Who each name typed in a scorekeeper is, among these people: the one called the same, or '' when nobody is.
 * Nobody is given to two names.
 */
export function matchNames(names: string[], people: Person[]): string[] {
  const taken = new Set<string>();
  return names.map(name => {
    const found = people.find(person => !taken.has(person.id) && plainName(person.name) === plainName(name));
    if (found) taken.add(found.id);
    return found?.id ?? '';
  });
}

/** The number in an id: 12 for «P12». For putting rows in the order they were made. */
export const idNumber = (id: string): number => Number(/\d+$/.exec(id)?.[0] ?? 0);

/** The first colour nobody wears yet; when all are taken, they start over. */
export function freeColor(taken: string[]): string {
  return PERSON_COLORS.find(color => !taken.includes(color)) ?? PERSON_COLORS[taken.length % PERSON_COLORS.length];
}

/**
 * The colour someone wears in an edition: their own; when someone else already wears it, their second one; and when
 * that one is taken too, the first colour nobody wears.
 */
export function seatColor(person: Pick<Person, 'color' | 'color2'>, taken: string[]): string {
  if (!taken.includes(person.color)) return person.color;
  return person.color2 && !taken.includes(person.color2) ? person.color2 : freeColor(taken);
}

/** The number a new edition is offered: one more than the highest ever given, also to an edition that was deleted. */
export const nextEventNumber = (events: GameEvent[]): number => 1 + Math.max(0, ...events.map(event => idNumber(event.id)));

/**
 * A number as someone types it at the table: «3,5» is 3.5. Empty is null, which means «not noted» and never 0.
 * Something that is not a number is undefined, for the form to say so.
 */
export function typedNumber(text: string): number | null | undefined {
  const clean = text.trim().replace(',', '.');
  if (clean === '') return null;
  if (!/^-?\d+(\.\d+)?$/.test(clean)) return undefined;
  const value = Number(clean);
  return Number.isFinite(value) ? value : undefined;
}

/**
 * Each player's place from what they scored in the game: the best score is 1, and players with the same score share
 * a place (1, 1, 3). `lowWins`: the game is won with the fewest points. A score that was not noted cannot be placed:
 * the answer is null until every score is there.
 */
export function placesFromScores(scores: (number | null)[], lowWins = false): number[] | null {
  if (scores.length === 0 || scores.some(score => score === null)) return null;
  const known = scores as number[];
  return known.map(score => 1 + known.filter(other => (lowWins ? other < score : other > score)).length);
}

/**
 * The tournament's points for each place, as in the first edition: the first takes as many points as there are
 * players at the table, and each place after it one fewer, down to 1. Players who share a place share the points of
 * the places they take up between them (two tied for first of four: 3.5 each).
 */
export function pointsFromPlaces(places: number[]): number[] {
  const players = places.length;
  const order = places.map((place, seat) => ({ place, seat })).sort((a, b) => a.place - b.place);
  const points = new Array<number>(players).fill(0);
  for (let start = 0; start < players;) {
    let end = start;
    while (end < players && order[end].place === order[start].place) end += 1;
    // Positions start+1 … end, counted from 1, are worth players-start … players-end+1.
    const shared = ((players - start) + (players - end + 1)) / 2;
    for (let index = start; index < end; index += 1) points[order[index].seat] = shared;
    start = end;
  }
  return points;
}

/**
 * What happened inside a play, line by line: a round, or one of the things the game counts (the eggs, the bonus
 * cards). `values` is what the line gave each player, by their id; someone it says nothing about is not in it.
 * `minus`: the line takes points away (the teardown pile of 5 TORRES), also when it took none from anybody.
 */
export interface DetailLine { label: string; values: Record<string, number>; minus?: boolean }
export const LABEL_LENGTH = 60;
export const DETAIL_LINES = 60;

/** The lines kept with a play. What is not a detail (nothing, a text that broke) reads as no lines. */
export function detailOf(sheet: string): DetailLine[] {
  if (!sheet) return [];
  try {
    const kept = JSON.parse(sheet) as { lines?: unknown } | null;
    if (typeof kept !== 'object' || kept === null || !Array.isArray(kept.lines)) return [];
    return kept.lines.flatMap(line => {
      if (typeof line !== 'object' || line === null) return [];
      const { label, values, minus } = line as Record<string, unknown>;
      if (typeof label !== 'string' || typeof values !== 'object' || values === null) return [];
      return [{ label, values: Object.fromEntries(Object.entries(values).filter(([, value]) => typeof value === 'number' && Number.isFinite(value))) as Record<string, number>, ...(minus === true ? { minus: true } : {}) }];
    }).slice(0, DETAIL_LINES);
  } catch { return []; }
}

/** The lines as they are kept: the ones that say something, and only about who played. '' when none is left. */
export function detailText(lines: DetailLine[], players: string[]): string {
  const kept = lines
    .map(line => ({ label: cleanName(line.label, LABEL_LENGTH), values: Object.fromEntries(players.flatMap(person => (line.values[person] === undefined ? [] : [[person, line.values[person]]]))), ...(line.minus ? { minus: true } : {}) }))
    .filter(line => Object.keys(line.values).length > 0)
    .slice(0, DETAIL_LINES);
  return kept.length > 0 ? JSON.stringify({ lines: kept }) : '';
}

/** What the lines add up to for one player, or null when none of them says anything about that player. */
export function detailTotal(lines: DetailLine[], person: string): number | null {
  const values = lines.flatMap(line => line.values[person] ?? []);
  return values.length > 0 ? Math.round(values.reduce((sum, value) => sum + value, 0) * 100) / 100 : null;
}

/**
 * The lines the last play of a game was noted with by hand, for the next one to start from: a game counts the same
 * things every time. The rounds a scorekeeper sent are not that: they are how one game went. None when no play of
 * it was noted by hand with a detail.
 */
export function detailLabels(plays: Play[], gameId: number): string[] {
  return detailShape(plays, gameId).map(line => line.label);
}

/**
 * Whether a line of a detail takes points away: it was kept as one that does; or, in a play kept before that was
 * written down, nothing in it adds and something in it subtracts.
 */
export function subtracts(line: DetailLine): boolean {
  if (line.minus) return true;
  const values = Object.values(line.values);
  return values.some(value => value < 0) && values.every(value => value <= 0);
}

/** The lines `detailLabels` speaks of, each with whether it took points away (the teardown pile of 5 TORRES). */
export function detailShape(plays: Play[], gameId: number): { label: string; minus: boolean }[] {
  for (const play of playsOfGame(plays, gameId).filter(one => one.source === 'manual')) {
    const lines = detailOf(play.sheet);
    if (lines.length > 0) return lines.map(line => ({ label: line.label, minus: subtracts(line) }));
  }
  return [];
}

/** Whether places can be the places of one play: whole numbers from 1 to the number of players, and someone first. */
export function validPlaces(places: number[]): boolean {
  return places.length > 0 && places.every(place => Number.isInteger(place) && place >= 1 && place <= places.length) && places.includes(1);
}

/** A play's results from the first place to the last; players who share a place keep the order they were given in. */
export const byPlace = (play: Play): Result[] => [...play.results].sort((a, b) => a.place - b.place);

/** Who won a play: everyone in the first place. */
export const winnersOf = (play: Play): string[] => play.results.filter(result => result.place === 1).map(result => result.person);

/** The plays that count, newest first: by their date, and on the same day the last one loaded first. */
export function newestFirst(plays: Play[]): Play[] {
  return plays.filter(play => play.active).sort((a, b) => (a.date === b.date ? idNumber(b.id) - idNumber(a.id) : a.date < b.date ? 1 : -1));
}

/** A game's history: its plays that count, newest first. */
export const playsOfGame = (plays: Play[], gameId: number): Play[] => newestFirst(plays.filter(play => play.gameId === gameId));

/** An edition's plays that count, in the order they were loaded. */
export const playsOfEvent = (plays: Play[], eventId: string): Play[] =>
  plays.filter(play => play.active && play.eventId === eventId).sort((a, b) => idNumber(a.id) - idNumber(b.id));

/** The games of an edition's table, in order: the ones it planned, then any other game a play of it was loaded for. */
export function gamesOfEvent(event: GameEvent, plays: Play[]): number[] {
  const games = event.games.map(slot => slot.gameId);
  for (const play of playsOfEvent(plays, event.id)) if (!games.includes(play.gameId)) games.push(play.gameId);
  return games;
}

export interface Standing {
  person: string;
  /** The place in the table, from 1. People with the same total share it. */
  rank: number;
  total: number;
  /** How many plays of the edition this person was in, and how many of them they won. */
  played: number;
  wins: number;
  /** The points each game gave, by the game's number. A game not played yet is not there. */
  byGame: Record<number, number>;
}

/**
 * An edition's table, worked out from its plays: everyone in the edition, and anyone else a play of it names, from
 * the most points to the fewest. The same total is the same place: the tournament has no tie-break yet.
 */
export function standings(event: GameEvent, plays: Play[]): Standing[] {
  const rows = new Map<string, Standing>();
  const row = (person: string) => {
    if (!rows.has(person)) rows.set(person, { person, rank: 0, total: 0, played: 0, wins: 0, byGame: {} });
    return rows.get(person) as Standing;
  };
  for (const seat of event.seats) row(seat.person);
  for (const play of playsOfEvent(plays, event.id)) {
    for (const result of play.results) {
      const standing = row(result.person);
      const points = result.points ?? 0;
      standing.total += points;
      standing.played += 1;
      if (result.place === 1) standing.wins += 1;
      standing.byGame[play.gameId] = (standing.byGame[play.gameId] ?? 0) + points;
    }
  }
  // A stable sort: people with the same total stay in the edition's own order.
  const sorted = [...rows.values()].sort((a, b) => b.total - a.total);
  sorted.forEach((standing, index) => { standing.rank = index > 0 && sorted[index - 1].total === standing.total ? sorted[index - 1].rank : index + 1; });
  return sorted;
}

/** Who leads an edition: everyone in the first place of its table, once a play was loaded. */
export function leadersOf(event: GameEvent, plays: Play[]): string[] {
  if (playsOfEvent(plays, event.id).length === 0) return [];
  return standings(event, plays).filter(standing => standing.rank === 1).map(standing => standing.person);
}

/** The editions that count, newest first. */
export const eventsNewestFirst = (events: GameEvent[]): GameEvent[] =>
  events.filter(event => event.active).sort((a, b) => (a.date === b.date ? idNumber(b.id) - idNumber(a.id) : a.date < b.date ? 1 : -1));

/** The edition a new play most likely belongs to: the newest one still open. */
export const openEvent = (events: GameEvent[]): GameEvent | null => eventsNewestFirst(events).find(event => !event.closed) ?? null;

/** A day as the rows keep it, 2026-12-20, and whether a text is one. */
export function isDay(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

/** Today, on this device's clock. */
export function today(now = new Date()): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

const LOCALES = { es: 'es-AR', en: 'en-US' } as const;
const partOf = (day: string, lang: 'en' | 'es', month: 'short' | 'long') => new Date(`${day}T00:00:00Z`).toLocaleDateString(LOCALES[lang], { month, timeZone: 'UTC' }).replace('.', '');

/** A day as it is read, with its month in letters: 20 dic 2026 in Spanish, Dec 20, 2026 in English. */
export function dayLabel(day: string, lang: 'en' | 'es'): string {
  if (!isDay(day)) return day;
  const date = Number(day.slice(8));
  return lang === 'es' ? `${date} ${partOf(day, lang, 'short')} ${day.slice(0, 4)}` : `${partOf(day, lang, 'short')} ${date}, ${day.slice(0, 4)}`;
}

/** A day written out, for the head of an edition: 20 de diciembre de 2026, December 20, 2026. */
export function dayLong(day: string, lang: 'en' | 'es'): string {
  if (!isDay(day)) return day;
  const date = Number(day.slice(8));
  return lang === 'es' ? `${date} de ${partOf(day, lang, 'long')} de ${day.slice(0, 4)}` : `${partOf(day, lang, 'long')} ${date}, ${day.slice(0, 4)}`;
}

/** The month an edition was held in, as a heading: Enero 2027, January 2027. */
export function monthLabel(day: string, lang: 'en' | 'es'): string {
  if (!isDay(day)) return day;
  const month = partOf(day, lang, 'long');
  return `${month.charAt(0).toUpperCase()}${month.slice(1)} ${day.slice(0, 4)}`;
}

/** The editions that count, newest first, under the month each one was held in. */
export function eventsByMonth(events: GameEvent[]): { month: string; events: GameEvent[] }[] {
  const months: { month: string; events: GameEvent[] }[] = [];
  for (const event of eventsNewestFirst(events)) {
    const month = event.date.slice(0, 7);
    const last = months[months.length - 1];
    if (last && last.month === month) last.events.push(event);
    else months.push({ month, events: [event] });
  }
  return months;
}

/** Whether what the backend answered is a tournament: only its shape, row by row, so a broken row cannot break a screen. */
export function asTournament(data: unknown): Tournament | null {
  if (typeof data !== 'object' || data === null) return null;
  const { ready, people, events, plays } = data as Record<string, unknown>;
  if (!Array.isArray(people) || !Array.isArray(events) || !Array.isArray(plays)) return null;
  const text = (value: unknown): value is string => typeof value === 'string';
  const numberOrNull = (value: unknown) => value === null || (typeof value === 'number' && Number.isFinite(value));
  const isPerson = (row: Person) => row && text(row.id) && text(row.name) && text(row.color) && typeof row.active === 'boolean';
  const isEvent = (row: GameEvent) => row && text(row.id) && text(row.name) && text(row.date) && typeof row.closed === 'boolean' && typeof row.active === 'boolean'
    && Array.isArray(row.seats) && row.seats.every(seat => seat && text(seat.person) && text(seat.color))
    && Array.isArray(row.games) && row.games.every(slot => slot && Number.isInteger(slot.gameId) && text(slot.discipline));
  const isPlay = (row: Play) => row && text(row.id) && Number.isInteger(row.gameId) && text(row.date) && text(row.eventId) && text(row.note) && text(row.source)
    && typeof row.active === 'boolean' && text(row.addedAt)
    && Array.isArray(row.results) && row.results.every(result => result && text(result.person) && numberOrNull(result.score) && Number.isInteger(result.place) && numberOrNull(result.points));
  // What a backend before the second colour and the detail answers, or a copy kept from then, has neither: none.
  return {
    ready: ready === true,
    people: (people as Person[]).filter(isPerson).map(row => ({ ...row, color2: text(row.color2) ? row.color2 : '' })),
    events: (events as GameEvent[]).filter(isEvent),
    plays: (plays as Play[]).filter(isPlay).map(row => ({ ...row, sheet: text(row.sheet) ? row.sheet : '' })),
  };
}

/** The tournament with a saved row in its place: the one with its id swapped, or added at the end. */
export function withRow<K extends 'people' | 'events' | 'plays'>(tournament: Tournament, list: K, row: Tournament[K][number]): Tournament {
  const rows = tournament[list] as { id: string }[];
  const next = rows.some(other => other.id === row.id) ? rows.map(other => (other.id === row.id ? row : other)) : [...rows, row];
  return { ...tournament, [list]: next };
}
