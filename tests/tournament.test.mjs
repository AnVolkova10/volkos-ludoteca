import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DISCIPLINES, PERSON_COLORS, asTournament, byPlace, cleanName, dayLabel, dayLong, detailLabels, detailOf, detailShape, detailText, detailTotal, eventsByMonth, eventsNewestFirst, freeColor, monthLabel, nextEventNumber, seatColor, gamesOfEvent, idNumber, isDay, leadersOf, matchNames, openEvent, placesFromScores, plainName, playsOfGame, pointsFromPlaces, standings, subtracts, typedNumber, validPlaces, winnersOf, withRow } from '../src/domain/tournament.ts';
import { loadBackend } from './backend/harness.mjs';

// The tournament's own rules (src/domain/tournament.ts): places, points and the table of an edition.

const seat = (person, color = 'red') => ({ person, color });
const result = (person, place, points, score = null) => ({ person, score, place, points });
let made = 0;
const play = (gameId, results, more = {}) => ({ id: `M${(made += 1)}`, gameId, date: '2026-12-20', eventId: 'T1', results, note: '', source: 'manual', sheet: '', active: true, addedAt: '', ...more });

// The first edition, as it was played on 20/12/2026 (docs/TORNEO_I_2026-12-20.md). P1 Ant, P2 Aylo, P3 Yani, P4 Aldi.
const TORNEO_I = { id: 'T1', name: 'Torneo I', date: '2026-12-20', seats: ['P1', 'P2', 'P3', 'P4'].map(person => seat(person)), games: [{ gameId: 10, discipline: 'strategy' }, { gameId: 20, discipline: 'dexterity' }, { gameId: 30, discipline: 'tactics' }, { gameId: 40, discipline: 'wit' }], closed: true, active: true };
const torneoPlays = () => [
  play(10, [result('P1', 1, 4), result('P2', 2, 3), result('P3', 3, 2), result('P4', 4, 1)]),
  play(20, [result('P1', 1, 4, 240), result('P4', 2, 3, 180), result('P3', 3, 2, 160), result('P2', 4, 1, 90)]),
  play(30, [result('P1', 1, 3.5, 40), result('P3', 1, 3.5, 40), result('P2', 3, 2, 37), result('P4', 4, 1, 32)]),
  play(40, [result('P2', 1, 4), result('P1', 2, 3), result('P3', 3, 2), result('P4', 4, 1)]),
];

test('the first takes as many points as there are players, and each place after it one fewer', () => {
  assert.deepEqual(pointsFromPlaces([1, 2, 3, 4]), [4, 3, 2, 1]);
  assert.deepEqual(pointsFromPlaces([3, 1, 2]), [1, 3, 2], 'in the order the players were given, not the order of the places');
  assert.deepEqual(pointsFromPlaces([1, 2, 3, 4, 5, 6]), [6, 5, 4, 3, 2, 1], 'six at the table, as on 2/1');
  assert.deepEqual(pointsFromPlaces([1]), [1]);
  assert.deepEqual(pointsFromPlaces([]), []);
});

test('players who share a place share the points of the places they take up', () => {
  assert.deepEqual(pointsFromPlaces([1, 1, 3, 4]), [3.5, 3.5, 2, 1], '5 TORRES in the first edition: Ant and Yani, 3.5 each');
  assert.deepEqual(pointsFromPlaces([1, 2, 2, 4]), [4, 2.5, 2.5, 1]);
  assert.deepEqual(pointsFromPlaces([1, 2, 2, 2]), [4, 2, 2, 2]);
  assert.deepEqual(pointsFromPlaces([1, 1, 1, 1]), [2.5, 2.5, 2.5, 2.5]);
  assert.deepEqual(pointsFromPlaces([1, 1, 2, 3]), [3.5, 3.5, 2, 1], 'places written 1, 1, 2, 3 mean the same as 1, 1, 3, 4');
  for (const places of [[1, 2, 3, 4, 5, 6], [1, 1, 3, 3, 5, 6], [2, 2, 2, 1, 5, 5]]) {
    assert.equal(pointsFromPlaces(places).reduce((sum, points) => sum + points, 0), 21, 'a play of six always gives out 21 points');
  }
});

test('places come from what each one scored, and the same score is the same place', () => {
  assert.deepEqual(placesFromScores([240, 90, 160, 180]), [1, 4, 3, 2], 'TORITO in the first edition');
  assert.deepEqual(placesFromScores([40, 37, 40, 32]), [1, 3, 1, 4], '5 TORRES: two first, nobody second');
  assert.deepEqual(placesFromScores([3, 1, 2], true), [3, 1, 2], 'a game won with the fewest points');
  assert.deepEqual(placesFromScores([-5, 0]), [2, 1]);
  assert.equal(placesFromScores([40, null, 32]), null, 'a score that was not noted is never 0: no places until it is there');
  assert.equal(placesFromScores([]), null);
});

test('places are whole numbers from 1 to the number of players, and someone is first', () => {
  assert.equal(validPlaces([1, 2, 3, 4]), true);
  assert.equal(validPlaces([1, 1, 3, 4]), true);
  assert.equal(validPlaces([2, 2, 3, 4]), false);
  assert.equal(validPlaces([1, 2, 5]), false);
  assert.equal(validPlaces([1, 1.5]), false);
  assert.equal(validPlaces([]), false);
});

test('the table of the first edition comes out as it was: 14.5, 10, 9.5 and 6', () => {
  const table = standings(TORNEO_I, torneoPlays());
  assert.deepEqual(table.map(row => [row.person, row.rank, row.total]), [['P1', 1, 14.5], ['P2', 2, 10], ['P3', 3, 9.5], ['P4', 4, 6]]);
  assert.deepEqual(table[0].byGame, { 10: 4, 20: 4, 30: 3.5, 40: 3 });
  assert.deepEqual([table[0].wins, table[1].wins, table[2].wins, table[3].wins], [3, 1, 1, 0]);
  assert.equal(table.every(row => row.played === 4), true);
  assert.deepEqual(leadersOf(TORNEO_I, torneoPlays()), ['P1']);
});

test('the table counts only the plays of its edition that were not voided', () => {
  const plays = [...torneoPlays(), play(10, [result('P4', 1, 4), result('P1', 2, 3)], { active: false }), play(10, [result('P4', 1, 4), result('P1', 2, 3)], { eventId: 'T2' }), play(10, [result('P4', 1, null), result('P1', 2, null)], { eventId: '' })];
  assert.deepEqual(standings(TORNEO_I, plays).map(row => row.total), [14.5, 10, 9.5, 6]);
});

test('before any play everyone is there with nothing, and nobody leads; the same total is the same place', () => {
  const table = standings(TORNEO_I, []);
  assert.deepEqual(table.map(row => [row.person, row.rank, row.total, row.played]), [['P1', 1, 0, 0], ['P2', 1, 0, 0], ['P3', 1, 0, 0], ['P4', 1, 0, 0]]);
  assert.deepEqual(leadersOf(TORNEO_I, []), []);
  const tied = standings(TORNEO_I, [play(10, [result('P2', 1, 3.5), result('P4', 1, 3.5), result('P1', 3, 2), result('P3', 4, 1)])]);
  assert.deepEqual(tied.map(row => [row.person, row.rank]), [['P2', 1], ['P4', 1], ['P1', 3], ['P3', 4]]);
});

test('someone a play names is in the table even when the edition does not list them, and a game outside the plan gets its column', () => {
  const plays = [play(99, [result('P9', 1, 2), result('P1', 2, 1)])];
  assert.deepEqual(standings(TORNEO_I, plays).map(row => row.person), ['P9', 'P1', 'P2', 'P3', 'P4']);
  assert.deepEqual(gamesOfEvent(TORNEO_I, plays), [10, 20, 30, 40, 99]);
});

test('two plays of the same game in an edition add up in that game', () => {
  const plays = [play(10, [result('P1', 1, 2), result('P2', 2, 1)]), play(10, [result('P1', 2, 1), result('P2', 1, 2)])];
  assert.deepEqual(standings(TORNEO_I, plays)[0].byGame, { 10: 3 });
});

test('a game\'s history is its plays that count, newest first', () => {
  const plays = [play(10, [result('P1', 1, null)], { id: 'M1', date: '2026-12-20' }), play(10, [result('P1', 1, null)], { id: 'M2', date: '2027-01-02' }), play(10, [result('P1', 1, null)], { id: 'M3', date: '2027-01-02' }), play(10, [result('P1', 1, null)], { id: 'M4', date: '2027-01-03', active: false }), play(20, [result('P1', 1, null)], { id: 'M5' })];
  assert.deepEqual(playsOfGame(plays, 10).map(one => one.id), ['M3', 'M2', 'M1']);
});

test('a play reads from the first place to the last, and everyone in the first place won', () => {
  const one = play(30, [result('P2', 3, 2), result('P1', 1, 3.5), result('P4', 4, 1), result('P3', 1, 3.5)]);
  assert.deepEqual(byPlace(one).map(row => row.person), ['P1', 'P3', 'P2', 'P4']);
  assert.deepEqual(winnersOf(one), ['P1', 'P3']);
});

test('the edition a new play goes to is the newest one still open', () => {
  const events = [{ ...TORNEO_I }, { ...TORNEO_I, id: 'T2', date: '2027-01-02', closed: false }, { ...TORNEO_I, id: 'T3', date: '2027-01-17', closed: false, active: false }];
  assert.equal(openEvent(events)?.id, 'T2');
  assert.equal(openEvent([TORNEO_I]), null);
  assert.deepEqual(eventsNewestFirst(events).map(event => event.id), ['T2', 'T1']);
});

test('the editions are listed under the month each one was held in, the newest month first', () => {
  const events = [{ ...TORNEO_I }, { ...TORNEO_I, id: 'T2', date: '2027-01-02' }, { ...TORNEO_I, id: 'T3', date: '2027-01-17' }, { ...TORNEO_I, id: 'T4', date: '2027-01-30', active: false }];
  assert.deepEqual(eventsByMonth(events).map(group => [group.month, group.events.map(event => event.id)]), [['2027-01', ['T3', 'T2']], ['2026-12', ['T1']]]);
  assert.deepEqual(eventsByMonth([]), []);
});

test('a number is read as it is typed at the table: empty is not noted, never 0', () => {
  assert.equal(typedNumber('3,5'), 3.5);
  assert.equal(typedNumber(' 240 '), 240);
  assert.equal(typedNumber('-5'), -5);
  assert.equal(typedNumber('0'), 0);
  assert.equal(typedNumber(''), null);
  assert.equal(typedNumber('   '), null);
  assert.equal(typedNumber('doce'), undefined);
  assert.equal(typedNumber('1e5'), undefined);
  assert.equal(typedNumber('3,5,1'), undefined);
});

test('names, ids, colours and days', () => {
  assert.equal(cleanName('  Ant   la  roja '), 'Ant la roja');
  assert.equal(cleanName('x'.repeat(40)).length, 24);
  assert.equal(idNumber('P12'), 12);
  assert.equal(freeColor([]), 'red');
  assert.equal(freeColor(['red', 'orange']), 'yellow');
  assert.equal(PERSON_COLORS.includes(freeColor([...PERSON_COLORS])), true, 'with every colour taken, they start over');
  assert.equal(isDay('2026-12-20'), true);
  assert.equal(isDay('2026-02-30'), false);
  assert.equal(isDay('20/12/2026'), false);
  assert.equal(dayLabel('2026-12-20', 'es'), '20 dic 2026', 'the month is read, in letters');
  assert.equal(dayLabel('2027-01-02', 'es'), '2 ene 2027');
  assert.equal(dayLong('2026-12-20', 'es'), '20 de diciembre de 2026');
  assert.equal(dayLong('2026-12-20', 'en'), 'December 20, 2026');
  assert.equal(dayLong('someday', 'en'), 'someday');
  assert.equal(monthLabel('2027-01-02', 'es'), 'Enero 2027');
  assert.equal(monthLabel('2027-01-17', 'en'), 'January 2027');
  assert.equal(dayLabel('2026-12-20', 'en'), 'Dec 20, 2026');
  assert.equal(dayLabel('someday', 'es'), 'someday');
});

test('the colours and the disciplines are the backend\'s own', () => {
  const backend = loadBackend();
  assert.deepEqual([...PERSON_COLORS], backend.config('PERSON_COLORS'));
  assert.deepEqual(DISCIPLINES.map(discipline => discipline.key), backend.config('DISCIPLINES'));
});

test('what the backend answers is taken row by row: a broken row is left out, and anything else is no tournament', () => {
  const person = { id: 'P1', name: 'Ant', color: 'red', color2: 'black', active: true };
  const good = play(10, [result('P1', 1, 4)]);
  const read = asTournament({ ready: true, people: [person, { id: 'P2' }, null], events: [TORNEO_I, { ...TORNEO_I, seats: 'P1' }], plays: [good, { ...good, results: [{ person: 'P1', place: 'first' }] }] });
  assert.deepEqual(read, { ready: true, people: [person], events: [TORNEO_I], plays: [good] });
  assert.equal(asTournament({ people: [] }), null);
  assert.equal(asTournament(null), null);
  assert.equal(asTournament({ people: [], events: [], plays: [] }).ready, false);
  // A copy kept before the second colour and the detail, or a backend from then: the rows are taken, with none.
  const without = (row, column) => Object.fromEntries(Object.entries(row).filter(([key]) => key !== column));
  const old = asTournament({ ready: true, people: [without(person, 'color2')], events: [], plays: [without(good, 'sheet')] });
  assert.deepEqual([old.people[0].color2, old.plays[0].sheet], ['', '']);
});

test('the colours are the ones the pieces of a game come in: black and white too, and no shade', () => {
  for (const color of ['black', 'white', 'gray', 'brown']) assert.ok(PERSON_COLORS.includes(color), color);
  assert.equal(PERSON_COLORS.includes('teal'), false);
  assert.equal(new Set(PERSON_COLORS).size, PERSON_COLORS.length);
});

test('in an edition someone wears their colour; taken, their second one; and that one taken too, a free one', () => {
  const ant = { color: 'red', color2: 'black' };
  assert.equal(seatColor(ant, ['green']), 'red');
  assert.equal(seatColor(ant, ['red', 'green']), 'black');
  assert.equal(seatColor(ant, ['red', 'black']), 'orange');
  assert.equal(seatColor({ color: 'red', color2: '' }, ['red']), 'orange');
});

test('a new edition is offered the number after the highest ever given, deleted ones too', () => {
  assert.equal(nextEventNumber([]), 1);
  assert.equal(nextEventNumber([{ ...TORNEO_I }, { ...TORNEO_I, id: 'T4', active: false }]), 5);
});

test('the detail of a play: its lines are kept for who played, add up, and what is not a detail reads as none', () => {
  const lines = [{ label: ' Aves ', values: { P1: 45, P2: 38 } }, { label: 'Huevos', values: { P1: 12.5, P3: 9 } }, { label: 'Vacía', values: {} }];
  const text = detailText(lines, ['P1', 'P2']);
  assert.deepEqual(detailOf(text), [{ label: 'Aves', values: { P1: 45, P2: 38 } }, { label: 'Huevos', values: { P1: 12.5 } }], 'a line that says nothing, and someone who did not play, are left out');
  assert.equal(detailText([{ label: 'Nada', values: {} }], ['P1']), '');
  assert.deepEqual([detailTotal(lines, 'P1'), detailTotal(lines, 'P2'), detailTotal(lines, 'P9')], [57.5, 38, null]);
  assert.equal(detailTotal([{ label: 'a', values: { P1: 0.1 } }, { label: 'b', values: { P1: 0.2 } }], 'P1'), 0.3);
  assert.equal(detailTotal([{ label: 'Derribo', values: { P1: -3 } }, { label: 'Torres', values: { P1: 10 } }], 'P1'), 7);
  for (const broken of ['', 'x', 'null', '[]', '{"players":["Ant"],"rounds":[[1]]}', '{"lines":"no"}']) assert.deepEqual(detailOf(broken), [], broken);
  assert.deepEqual(detailOf('{"lines":[{"label":"Aves","values":{"P1":"45","P2":7}},{"label":3},null]}'), [{ label: 'Aves', values: { P2: 7 } }]);
});

test('the next play of a game starts from the lines its last play was noted with', () => {
  const noted = labels => detailText(labels.map(label => ({ label, values: { P1: 1 } })), ['P1']);
  const plays = [
    play(10, [result('P1', 1, null)], { date: '2026-12-20', sheet: noted(['Aves', 'Huevos']) }),
    play(10, [result('P1', 1, null)], { date: '2027-01-02', sheet: noted(['Aves', 'Huevos', 'Néctar']) }),
    play(10, [result('P1', 1, null)], { date: '2027-01-17' }),
    play(10, [result('P1', 1, null)], { date: '2027-02-01', sheet: noted(['Otra']), active: false }),
    play(20, [result('P1', 1, null)], { sheet: noted(['Ronda 1']) }),
    play(10, [result('P1', 1, null)], { date: '2027-01-20', sheet: noted(['Ronda 1 · Toro']), source: 'torito' }),
  ];
  assert.deepEqual(detailLabels(plays, 10), ['Aves', 'Huevos', 'Néctar'], 'the newest noted by hand that has one: not a voided play, nor the rounds a scorekeeper sent');
  assert.deepEqual(detailLabels(plays, 30), []);
});

test('a line of a detail that only takes points away is one that subtracts, and the next play of the game knows it', () => {
  assert.equal(subtracts({ label: 'Derribo', values: { P1: -3, P2: 0 } }), true);
  assert.equal(subtracts({ label: 'Derribo', values: { P1: 0, P2: 0 } }), false, 'nothing taken away yet: it is not known to subtract');
  assert.equal(subtracts({ label: 'Ronda 2', values: { P1: -10, P2: 40 } }), false, 'a round where someone lost points is still a round');
  assert.equal(subtracts({ label: 'Vacía', values: {} }), false);
  const sheet = detailText([{ label: 'Torres', values: { P1: 43, P2: 40 } }, { label: 'Derribo', values: { P1: -3, P2: 0 } }], ['P1', 'P2']);
  const towers = [{ ...play(30, [result('P1', 1, 2), result('P2', 2, 1)]), id: 'M9', sheet, source: 'manual' }];
  assert.deepEqual(detailShape(towers, 30), [{ label: 'Torres', minus: false }, { label: 'Derribo', minus: true }]);
  assert.deepEqual(detailShape(towers, 10), []);
  // Written down with the line, it is known also when the pile took nothing from anybody; and it is kept as written.
  const clean = detailText([{ label: 'Torres', values: { P1: 43 } }, { label: 'Derribo', values: { P1: 0 }, minus: true }], ['P1']);
  assert.deepEqual(detailOf(clean), [{ label: 'Torres', values: { P1: 43 } }, { label: 'Derribo', values: { P1: 0 }, minus: true }]);
  assert.equal(subtracts(detailOf(clean)[1]), true);
  assert.deepEqual(detailShape([{ ...play(30, [result('P1', 1, 2)]), id: 'M10', sheet: clean, source: 'manual' }], 30), [{ label: 'Torres', minus: false }, { label: 'Derribo', minus: true }]);
  assert.deepEqual(detailOf('{"lines":[{"label":"A","values":{"P1":1},"minus":"yes"}]}'), [{ label: 'A', values: { P1: 1 } }], 'only a true is a line that subtracts');
});

test('a saved row takes the place of the one with its id, or goes at the end', () => {
  const start = { ready: true, people: [{ id: 'P1', name: 'Ailo', color: 'green', color2: '', active: true }], events: [], plays: [] };
  const renamed = withRow(start, 'people', { id: 'P1', name: 'Aylo', color: 'green', color2: '', active: true });
  assert.deepEqual(renamed.people.map(person => person.name), ['Aylo']);
  assert.deepEqual(withRow(renamed, 'people', { id: 'P2', name: 'Yani', color: 'purple', color2: '', active: true }).people.map(person => person.id), ['P1', 'P2']);
  assert.deepEqual(start.people[0].name, 'Ailo', 'the one before is not changed');
});

test('a name typed in a scorekeeper is the person called the same, whatever its capitals and accents', () => {
  const people = [{ id: 'P1', name: 'Ant', color: 'red', color2: '', active: true }, { id: 'P2', name: 'Aylo', color: 'green', color2: '', active: true }, { id: 'P3', name: 'Ángela M', color: 'blue', color2: '', active: true }];
  assert.deepEqual(matchNames(['ant', ' AYLO ', 'angela  m', 'Yani'], people), ['P1', 'P2', 'P3', '']);
  assert.deepEqual(matchNames(['Ant', 'Ant'], people), ['P1', ''], 'nobody is given to two names');
  assert.deepEqual(matchNames([], people), []);
  assert.equal(plainName('  ÁNGELA   M '), 'angela m');
});
