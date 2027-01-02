import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSeed } from '../scripts/import/build.mjs';
import { TOURNAMENT_NOT_TEXT, TOURNAMENT_TABS, seedToTabs } from '../scripts/lib/tabs.mjs';
import { pointsFromPlaces, standings } from '../src/domain/tournament.ts';
import { loadBackend } from './backend/harness.mjs';
import { corrections, exported } from './fixtures/miniExport.mjs';

// The tournament in the backend (apps-script/Tournament.gs): anyone reads it, saving asks for the key, a row is saved
// whole, and a save that arrives twice adds one row.

const KEY = 'the-key';
const seed = () => buildSeed(exported(), corrections()).seed;
const emptyTabs = () => Object.fromEntries(Object.entries(TOURNAMENT_TABS).map(([name, columns]) => [name, [[...columns]]]));
const backend = (options = {}) => loadBackend({ tabs: { ...seedToTabs(seed()), ...emptyTabs() }, properties: { SPREADSHEET_ID: 'x', WRITE_KEY: KEY }, ...options });
const codes = answer => answer.errors.map(issue => issue.code);
let count = 0;
const token = () => `token${String((count += 1)).padStart(12, '0')}`;
const GAMES = seed().games.map(game => game.id);

/** A backend with these people, who answers their ids by name. */
function withPeople(names, options = {}) {
  const server = backend(options);
  const ids = {};
  names.forEach((name, index) => {
    const answer = server.post('savePerson', { name, color: ['red', 'green', 'purple', 'blue', 'yellow', 'pink'][index % 6], token: token() }, KEY);
    assert.equal(answer.ok, true, JSON.stringify(answer.errors));
    ids[name] = answer.data.person.id;
  });
  return { server, ids };
}
const seats = ids => Object.values(ids).map((person, index) => ({ person, color: ['red', 'green', 'purple', 'blue', 'yellow', 'pink'][index % 6] }));
const results = (ids, rows) => rows.map(([name, place, points, score = null]) => ({ person: ids[name], score, place, points }));
const cell = (server, tab, row, column) => server.rows(tab)[row][server.rows(tab)[0].indexOf(column)];

test('the writer and the backend agree on the tournament\'s tabs and their columns', () => {
  const server = loadBackend();
  assert.deepEqual(Object.keys(TOURNAMENT_TABS), ['TAB_PEOPLE', 'TAB_EVENTS', 'TAB_PLAYS'].map(name => server.config(name)));
  assert.deepEqual(TOURNAMENT_TABS.People, server.config('PEOPLE_COLUMNS'));
  assert.deepEqual(TOURNAMENT_TABS.Events, server.config('EVENT_COLUMNS'));
  assert.deepEqual(TOURNAMENT_TABS.Plays, server.config('PLAY_COLUMNS'));
  for (const column of TOURNAMENT_NOT_TEXT) assert.equal(Object.values(TOURNAMENT_TABS).some(columns => columns.includes(column)), true);
});

test('without the three tabs there is no tournament, the collection reads the same, and nothing can be saved', () => {
  const server = loadBackend({ tabs: seedToTabs(seed()), properties: { SPREADSHEET_ID: 'x', WRITE_KEY: KEY } });
  const read = server.get('getTournament');
  assert.equal(read.ok, true);
  assert.deepEqual(read.data, { ready: false, people: [], events: [], plays: [] });
  assert.deepEqual(server.get('getBootstrap').data, { ...seed(), layout: null });
  assert.deepEqual(codes(server.post('savePerson', { name: 'Ant', color: 'red', token: token() }, KEY)), ['missing_tab']);
});

test('the tabs change nothing in the collection, and the tournament is not part of it', () => {
  const server = backend();
  const collection = server.get('getBootstrap');
  assert.deepEqual(collection.data, { ...seed(), layout: null });
  assert.deepEqual(collection.errors, []);
  assert.deepEqual(server.get('getTournament').data, { ready: true, people: [], events: [], plays: [] });
});

test('reading needs no key; saving is refused without it, and as a GET', () => {
  const server = backend();
  for (const [action, payload] of [['savePerson', { name: 'Ant', color: 'red', token: token() }], ['saveEvent', { name: 'Torneo I', date: '2026-12-20', seats: [], games: [], token: token() }], ['savePlay', { gameId: GAMES[0], date: '2026-12-20', eventId: '', results: [], token: token() }]]) {
    assert.deepEqual(codes(server.post(action, payload)), ['unauthorized'], action);
    assert.deepEqual(codes(server.post(action, payload, 'not-the-key')), ['unauthorized'], action);
    assert.deepEqual(codes(server.get(action)), ['unsupported_action'], action);
  }
  for (const tab of Object.keys(TOURNAMENT_TABS)) assert.deepEqual(server.writes(tab), []);
  assert.equal(server.locks.taken, 0);
});

test('each person gets an id that is never used again, and a name is corrected without changing it', () => {
  const { server, ids } = withPeople(['Ant', 'Ailo', 'Yani']);
  assert.deepEqual(ids, { Ant: 'P1', Ailo: 'P2', Yani: 'P3' });
  const renamed = server.post('savePerson', { id: 'P2', name: 'Aylo', color: 'green' }, KEY);
  assert.deepEqual(renamed.data.person, { id: 'P2', name: 'Aylo', color: 'green', color2: '', active: true });
  // Someone who leaves keeps their row and their id; the next person gets the next number.
  assert.equal(server.post('savePerson', { id: 'P3', name: 'Yani', color: 'purple', active: false }, KEY).data.person.active, false);
  assert.equal(server.post('savePerson', { name: 'Aldi', color: 'blue', token: token() }, KEY).data.person.id, 'P4');
  assert.deepEqual(server.get('getTournament').data.people.map(person => [person.id, person.name, person.active]), [['P1', 'Ant', true], ['P2', 'Aylo', true], ['P3', 'Yani', false], ['P4', 'Aldi', true]]);
  assert.equal(server.rows('People').length, 5, 'four people and the header: no row was removed or added twice');
});

test('a person needs a name nobody else has, and a colour of the list', () => {
  const { server } = withPeople(['Ant']);
  for (const [payload, code] of [[{ name: '', color: 'red' }, 'invalid_value'], [{ name: '   ', color: 'red' }, 'invalid_value'], [{ name: 'x'.repeat(25), color: 'red' }, 'invalid_value'], [{ name: 'Yani', color: 'fuchsia' }, 'invalid_value'], [{ name: 'Yani' }, 'invalid_value'], [{ name: 'ant', color: 'blue' }, 'name_taken'], [{ name: 'Yani', color: 'red', active: 'yes' }, 'invalid_value'], [{ name: 42, color: 'red' }, 'invalid_value']]) {
    assert.deepEqual(codes(server.post('savePerson', { ...payload, token: token() }, KEY)), [code], JSON.stringify(payload));
  }
  assert.deepEqual(codes(server.post('savePerson', { id: 'P9', name: 'Yani', color: 'red' }, KEY)), ['person_not_found']);
  assert.deepEqual(codes(server.post('savePerson', { name: 'Yani', color: 'red' }, KEY)), ['invalid_payload'], 'a new row without its number');
  assert.deepEqual(codes(server.post('savePerson', { name: 'Yani', color: 'red', token: 'short' }, KEY)), ['invalid_payload']);
  assert.equal(server.rows('People').length, 2, 'nothing refused was written');
  // The same name can be kept by the person who has it.
  assert.equal(server.post('savePerson', { id: 'P1', name: 'ANT', color: 'blue' }, KEY).ok, true);
});

test('a save that arrives twice adds one row: a person, an edition and a play', () => {
  const { server, ids } = withPeople(['Ant', 'Aylo']);
  const person = { name: 'Yani', color: 'purple', token: token() };
  const first = server.post('savePerson', person, KEY);
  const second = server.post('savePerson', person, KEY);
  assert.deepEqual(second.data, first.data);
  assert.equal(server.rows('People').length, 4);

  const event = { name: 'Torneo I', date: '2026-12-20', seats: seats(ids), games: [{ gameId: GAMES[0], discipline: 'strategy' }], token: token() };
  assert.deepEqual(server.post('saveEvent', event, KEY).data, server.post('saveEvent', event, KEY).data);
  assert.equal(server.rows('Events').length, 2);

  const play = { gameId: GAMES[0], date: '2026-12-20', eventId: 'T1', results: results(ids, [['Ant', 1, 2], ['Aylo', 2, 1]]), token: token() };
  const saved = server.post('savePlay', play, KEY);
  assert.deepEqual(server.post('savePlay', play, KEY).data, saved.data);
  // Even when what is sent again no longer fits (the edition lost someone meanwhile), the answer is the row it added.
  assert.equal(server.post('saveEvent', { id: 'T1', name: 'Torneo I', date: '2026-12-20', seats: seats(ids).slice(0, 1), games: [] }, KEY).ok, true);
  assert.deepEqual(server.post('savePlay', play, KEY).data, saved.data);
  assert.equal(server.rows('Plays').length, 2, 'the points of a play are counted once');
  assert.equal(server.get('getTournament').data.plays.length, 1);
});

test('an edition keeps who plays, each with a colour, and its games in order with their discipline', () => {
  const { server, ids } = withPeople(['Ant', 'Aylo', 'Yani', 'Aldi']);
  const games = [{ gameId: GAMES[1], discipline: 'strategy' }, { gameId: GAMES[0], discipline: '' }];
  const saved = server.post('saveEvent', { name: '  Torneo   I ', date: '2026-12-20', seats: seats(ids), games, token: token() }, KEY);
  assert.deepEqual(saved.data.event, { id: 'T1', name: 'Torneo I', date: '2026-12-20', seats: seats(ids), games, closed: false, active: true });
  assert.equal(cell(server, 'Events', 1, 'participants'), 'P1:red | P2:green | P3:purple | P4:blue');
  assert.equal(cell(server, 'Events', 1, 'games'), `${GAMES[1]}:strategy | ${GAMES[0]}:`);
  assert.equal(cell(server, 'Events', 1, 'date'), '2026-12-20');
  assert.equal(server.formats('Events').get(`2:${TOURNAMENT_TABS.Events.indexOf('date') + 1}`), '@', 'the day goes into a plain-text cell: Sheets must not turn it into a date');

  const closed = server.post('saveEvent', { id: 'T1', name: 'Torneo I', date: '2026-12-20', seats: seats(ids).slice(0, 3), games: games.slice(0, 1), closed: true }, KEY);
  assert.equal(closed.data.event.closed, true);
  assert.equal(closed.data.event.seats.length, 3);
  assert.deepEqual(server.get('getTournament').data.events, [closed.data.event]);
  assert.equal(server.rows('Events').length, 2);
});

test('an edition is refused when it names someone or a game that does not exist, twice the same, or a day that is not one', () => {
  const { server, ids } = withPeople(['Ant', 'Aylo']);
  const good = { name: 'Torneo II', date: '2027-01-02', seats: seats(ids), games: [{ gameId: GAMES[0], discipline: 'risk' }] };
  for (const [change, code] of [[{ name: '' }, 'invalid_value'], [{ date: '2/1/2027' }, 'invalid_value'], [{ date: '2027-02-30' }, 'invalid_value'], [{ seats: [{ person: 'P9', color: 'red' }] }, 'person_not_found'], [{ seats: [...seats(ids), seats(ids)[0]] }, 'invalid_value'], [{ seats: [{ person: 'P1', color: 'fuchsia' }] }, 'invalid_value'], [{ seats: 'P1' }, 'invalid_value'], [{ games: [{ gameId: 987654, discipline: '' }] }, 'game_not_found'], [{ games: [{ gameId: GAMES[0], discipline: 'luck' }] }, 'invalid_value'], [{ games: [good.games[0], good.games[0]] }, 'invalid_value'], [{ closed: 'no' }, 'invalid_value']]) {
    assert.deepEqual(codes(server.post('saveEvent', { ...good, ...change, token: token() }, KEY)), [code], JSON.stringify(change));
  }
  assert.equal(server.rows('Events').length, 1);
  assert.deepEqual(codes(server.post('saveEvent', { ...good, id: 'E5' }, KEY)), ['event_not_found']);
});

test('a play keeps what each one scored, their place and their points; empty is not noted, never 0', () => {
  const { server, ids } = withPeople(['Ant', 'Aylo', 'Yani', 'Aldi']);
  server.post('saveEvent', { name: 'Torneo I', date: '2026-12-20', seats: seats(ids), games: [], token: token() }, KEY);
  const torito = results(ids, [['Ant', 1, 4, 240], ['Aldi', 2, 3, 180], ['Yani', 3, 2, 160], ['Aylo', 4, 1, 90]]);
  const saved = server.post('savePlay', { gameId: GAMES[0], date: '2026-12-20', eventId: 'T1', results: torito, note: ' Se jugó a  200 ', token: token() }, KEY);
  assert.equal(saved.ok, true, JSON.stringify(saved.errors));
  assert.deepEqual({ ...saved.data.play, addedAt: '' }, { id: 'M1', gameId: GAMES[0], date: '2026-12-20', eventId: 'T1', results: torito, note: 'Se jugó a 200', source: 'manual', sheet: '', active: true, addedAt: '' });
  assert.equal(Number.isNaN(Date.parse(saved.data.play.addedAt)), false);
  assert.equal(cell(server, 'Plays', 1, 'results'), 'P1:240:1:4 | P4:180:2:3 | P3:160:3:2 | P2:90:4:1');

  // Places only, and a tie that shares its points by halves.
  const wingspan = results(ids, [['Ant', 1, 3.5], ['Yani', 1, 3.5], ['Aylo', 3, 2], ['Aldi', 4, 1]]);
  const second = server.post('savePlay', { gameId: GAMES[1], date: '2026-12-20', eventId: 'T1', results: wingspan, token: token() }, KEY);
  assert.deepEqual(second.data.play.results, wingspan);
  assert.equal(cell(server, 'Plays', 2, 'results'), 'P1::1:3.5 | P3::1:3.5 | P2::3:2 | P4::4:1');
  assert.equal(second.data.play.results[0].score, null);

  // A score of 0 and a negative one are scores.
  const third = server.post('savePlay', { gameId: GAMES[0], date: '2026-12-21', eventId: '', results: results(ids, [['Ant', 1, null, 0], ['Aylo', 2, null, -5]]), token: token() }, KEY);
  assert.deepEqual(third.data.play.results.map(row => row.score), [0, -5]);
  assert.deepEqual(server.get('getTournament').data.plays.map(play => play.id), ['M1', 'M2', 'M3']);
});

test('the first edition, loaded play by play, gives the table it had', () => {
  const { server, ids } = withPeople(['Ant', 'Aylo', 'Yani', 'Aldi']);
  server.post('saveEvent', { name: 'Torneo I', date: '2026-12-20', seats: seats(ids), games: [], token: token() }, KEY);
  const load = (gameId, rows) => {
    const points = pointsFromPlaces(rows.map(([, place]) => place));
    const answer = server.post('savePlay', { gameId, date: '2026-12-20', eventId: 'T1', results: rows.map(([name, place, score = null], index) => ({ person: ids[name], score, place, points: points[index] })), token: token() }, KEY);
    assert.equal(answer.ok, true, JSON.stringify(answer.errors));
  };
  load(GAMES[0], [['Ant', 1], ['Aylo', 2], ['Yani', 3], ['Aldi', 4]]);
  load(GAMES[1], [['Ant', 1, 240], ['Aldi', 2, 180], ['Yani', 3, 160], ['Aylo', 4, 90]]);
  load(GAMES[2], [['Ant', 1, 40], ['Yani', 1, 40], ['Aylo', 3, 37], ['Aldi', 4, 32]]);
  load(GAMES[0], [['Aylo', 1], ['Ant', 2], ['Yani', 3], ['Aldi', 4]]);
  const { events, plays } = server.get('getTournament').data;
  assert.deepEqual(standings(events[0], plays).map(row => [row.person, row.total]), [[ids.Ant, 14.5], [ids.Aylo, 10], [ids.Yani, 9.5], [ids.Aldi, 6]]);
});

test('a play is corrected in its own row, and a voided one stays with its id', () => {
  const { server, ids } = withPeople(['Ant', 'Aylo']);
  const first = server.post('savePlay', { gameId: GAMES[0], date: '2026-12-20', eventId: '', results: results(ids, [['Ant', 1, null, 10], ['Aylo', 2, null, 8]]), note: 'primera', source: 'flip7', sheet: '{"players":["Ant","Aylo"]}', token: token() }, KEY);
  const added = first.data.play.addedAt;
  const corrected = server.post('savePlay', { id: 'M1', gameId: GAMES[1], date: '2026-12-21', eventId: '', results: results(ids, [['Aylo', 1, null, 12], ['Ant', 2, null, 10]]) }, KEY);
  assert.equal(corrected.ok, true, JSON.stringify(corrected.errors));
  assert.deepEqual([corrected.data.play.gameId, corrected.data.play.date, corrected.data.play.results[0].person], [GAMES[1], '2026-12-21', ids.Aylo]);
  assert.equal(corrected.data.play.note, 'primera', 'what the correction does not say stays as it was');
  assert.equal(corrected.data.play.source, 'flip7');
  assert.equal(cell(server, 'Plays', 1, 'sheet'), '{"players":["Ant","Aylo"]}');
  assert.equal(corrected.data.play.addedAt, added);
  assert.equal(server.rows('Plays').length, 2);

  const voided = server.post('savePlay', { ...corrected.data.play, active: false }, KEY);
  assert.equal(voided.data.play.active, false);
  assert.equal(server.post('savePlay', { gameId: GAMES[0], date: '2026-12-22', eventId: '', results: results(ids, [['Ant', 1, null]]), token: token() }, KEY).data.play.id, 'M2');
});

test('a play is refused when it does not add up', () => {
  const { server, ids } = withPeople(['Ant', 'Aylo', 'Yani']);
  server.post('saveEvent', { name: 'Torneo I', date: '2026-12-20', seats: seats(ids).slice(0, 2), games: [], token: token() }, KEY);
  const good = { gameId: GAMES[0], date: '2026-12-20', eventId: 'T1', results: results(ids, [['Ant', 1, 2], ['Aylo', 2, 1]]) };
  const bad = [
    [{ gameId: 987654 }, 'game_not_found'],
    [{ gameId: '1' }, 'game_not_found'],
    [{ date: 'ayer' }, 'invalid_value'],
    [{ eventId: 'E9' }, 'event_not_found'],
    [{ results: [] }, 'invalid_value'],
    [{ results: 'Ant' }, 'invalid_value'],
    [{ results: results(ids, [['Ant', 1, 2], ['Ant', 2, 1]]) }, 'invalid_value'],
    [{ results: [{ person: 'P9', score: null, place: 1, points: 2 }] }, 'person_not_found'],
    [{ results: results(ids, [['Ant', 1, 2], ['Yani', 2, 1]]) }, 'not_in_event'],
    [{ results: results(ids, [['Ant', 2, 2], ['Aylo', 2, 1]]) }, 'invalid_value'],
    [{ results: results(ids, [['Ant', 1, 2], ['Aylo', 3, 1]]) }, 'invalid_value'],
    [{ results: results(ids, [['Ant', 1, 2], ['Aylo', 1.5, 1]]) }, 'invalid_value'],
    [{ results: results(ids, [['Ant', 1, null], ['Aylo', 2, 1]]) }, 'invalid_value'],
    [{ results: results(ids, [['Ant', 1, -1], ['Aylo', 2, 1]]) }, 'invalid_value'],
    [{ results: results(ids, [['Ant', 1, 2.125], ['Aylo', 2, 1]]) }, 'invalid_value'],
    [{ results: results(ids, [['Ant', 1, 2, 'many'], ['Aylo', 2, 1]]) }, 'invalid_value'],
    [{ results: results(ids, [['Ant', 1, 2, 1e-7], ['Aylo', 2, 1]]) }, 'invalid_value'],
    [{ eventId: '', results: results(ids, [['Ant', 1, 2], ['Aylo', 2, 1]]) }, 'invalid_value'],
    [{ note: 'x'.repeat(301) }, 'invalid_value'],
    [{ source: 'telepathy' }, 'invalid_value'],
    [{ sheet: 'x'.repeat(20001) }, 'invalid_value'],
    [{ active: 1 }, 'invalid_value'],
  ];
  for (const [change, code] of bad) {
    const answer = server.post('savePlay', { ...good, ...change, token: token() }, KEY);
    assert.equal(answer.ok, false, JSON.stringify(change));
    assert.equal(codes(answer).includes(code), true, `${JSON.stringify(change)}: ${codes(answer)}`);
  }
  assert.equal(server.rows('Plays').length, 1, 'nothing refused was written');
  assert.deepEqual(codes(server.post('savePlay', { ...good, id: 'M7' }, KEY)), ['play_not_found']);
  assert.equal(server.post('savePlay', { ...good, token: token() }, KEY).ok, true);
});

test('a row that cannot be read is reported and left out, and the rest still loads', () => {
  const { server, ids } = withPeople(['Ant', 'Aylo']);
  server.post('savePlay', { gameId: GAMES[0], date: '2026-12-20', eventId: '', results: results(ids, [['Ant', 1, null]]), token: token() }, KEY);
  const tabs = { ...seedToTabs(seed()), People: server.rows('People'), Events: [[...TOURNAMENT_TABS.Events], ['T1', 'Rota', '2026-12-20', 'Ant y Aylo', '', false, true, '']], Plays: [...server.rows('Plays'), ['M2', GAMES[0], '2026-12-20', '', 'P1:first', '', 'manual', '', true, '', '', ''], ['M1', GAMES[0], '2026-12-20', '', 'P1::1:', '', 'manual', '', true, '', '', ''], ['', GAMES[0], '2026-12-20', '', 'P1::1:', '', 'manual', '', true, '', '', '']] };
  const read = loadBackend({ tabs }).get('getTournament');
  assert.equal(read.ok, true);
  assert.deepEqual(read.data.plays.map(play => play.id), ['M1']);
  assert.deepEqual(read.data.events, []);
  assert.equal(read.data.people.length, 2);
  assert.deepEqual(codes(read).sort(), ['duplicate_id', 'unreadable_row', 'unreadable_row', 'unreadable_row']);
  assert.equal(read.meta.hasWarnings, true);
});

test('a day someone turned into a date by hand still reads as a day', () => {
  const tabs = { ...seedToTabs(seed()), ...emptyTabs() };
  tabs.People.push(['P1', 'Ant', 'red', true, '', '']);
  tabs.Plays.push(['M1', GAMES[0], new Date('2026-12-20T00:00:00.000Z'), '', 'P1::1:', '', 'manual', '', true, '', '', '']);
  assert.equal(loadBackend({ tabs }).get('getTournament').data.plays[0].date, '2026-12-20');
});

test('a tab that is full gets more rows before a row is added', () => {
  const { server } = withPeople(['Ant'], { maxRows: 2 });
  const answer = server.post('savePerson', { name: 'Aylo', color: 'green', token: token() }, KEY);
  assert.equal(answer.ok, true, JSON.stringify(answer.errors));
  assert.equal(server.rows('People').length, 3);
});

test('a save while another one runs answers busy, and writes nothing', () => {
  const server = backend({ busy: true });
  assert.deepEqual(codes(server.post('savePerson', { name: 'Ant', color: 'red', token: token() }, KEY)), ['busy']);
  assert.deepEqual(server.writes('People'), []);
});

test('the tokens of a save are never answered', () => {
  const { server, ids } = withPeople(['Ant']);
  server.post('savePlay', { gameId: GAMES[0], date: '2026-12-20', eventId: '', results: results(ids, [['Ant', 1, null]]), token: token() }, KEY);
  assert.equal(JSON.stringify(server.get('getTournament')).includes('token0000'), false);
});

test('a play keeps its detail as the app wrote it, answers it to whoever reads, and a save that leaves it out keeps it', () => {
  const { server, ids } = withPeople(['Ant', 'Aylo']);
  const sheet = JSON.stringify({ lines: [{ label: 'Huevos', values: { P1: 12, P2: 9 } }] });
  const play = { gameId: GAMES[0], date: '2026-12-20', eventId: '', results: results(ids, [['Ant', 1, null, 80], ['Aylo', 2, null, 71]]) };
  const saved = server.post('savePlay', { ...play, sheet, token: token() }, KEY);
  assert.equal(saved.data.play.sheet, sheet);
  assert.equal(server.get('getTournament').data.plays[0].sheet, sheet);
  assert.equal(server.formats('Plays').get(`2:${TOURNAMENT_TABS.Plays.indexOf('sheet') + 1}`), '@');
  // Voiding a play says nothing about its detail: it stays.
  assert.equal(server.post('savePlay', { ...play, id: 'M1', active: false }, KEY).data.play.sheet, sheet);
  assert.equal(server.post('savePlay', { ...play, id: 'M1', sheet: '' }, KEY).data.play.sheet, '', 'and said empty, it is taken out');
  assert.deepEqual(codes(server.post('savePlay', { ...play, id: 'M1', sheet: 'x'.repeat(20001) }, KEY)), ['invalid_value']);
});

test('a person can have a second colour: another one of the list, or none', () => {
  const { server } = withPeople(['Ant']);
  const save = payload => server.post('savePerson', { id: 'P1', name: 'Ant', color: 'red', ...payload }, KEY);
  assert.equal(save({ color2: 'black' }).data.person.color2, 'black');
  assert.equal(cell(server, 'People', 1, 'color2'), 'black');
  assert.equal(save({}).data.person.color2, 'black', 'left out, it stays: a phone with the page of before says nothing about it');
  assert.equal(save({ color2: 'red' }).data.person.color2, '', 'the same as the first is no second colour');
  assert.equal(save({ color2: 'white' }).data.person.color2, 'white');
  assert.equal(save({ color2: '' }).data.person.color2, '');
  assert.deepEqual(codes(save({ color2: 'teal' })), ['invalid_value'], 'a shade is not a colour of the list');
  assert.deepEqual(codes(save({ color2: 7 })), ['invalid_value']);
  const added = server.post('savePerson', { name: 'Aylo', color: 'green', color2: 'brown', token: token() }, KEY);
  assert.deepEqual(added.data.person, { id: 'P2', name: 'Aylo', color: 'green', color2: 'brown', active: true });
});

test('a People tab from before the second colour still reads, and says what it lacks when someone saves', () => {
  const tabs = { ...seedToTabs(seed()), ...emptyTabs() };
  tabs.People = [['id', 'name', 'color', 'active', 'token'], ['P1', 'Ant', 'red', true, '']];
  const server = loadBackend({ tabs, properties: { SPREADSHEET_ID: 'x', WRITE_KEY: KEY } });
  assert.deepEqual(server.get('getTournament').data.people, [{ id: 'P1', name: 'Ant', color: 'red', color2: '', active: true }]);
  assert.deepEqual(codes(server.post('savePerson', { id: 'P1', name: 'Ant', color: 'blue' }, KEY)), ['missing_column']);
});

test('an edition is T and its number: the next one, or the one it is asked to have, and never one that was given', () => {
  const { server, ids } = withPeople(['Ant', 'Aylo']);
  const edition = (more = {}) => server.post('saveEvent', { name: 'Torneo', date: '2026-12-20', seats: seats(ids), games: [], token: token(), ...more }, KEY);
  assert.equal(edition().data.event.id, 'T1');
  assert.equal(edition({ number: 5 }).data.event.id, 'T5');
  assert.equal(edition().data.event.id, 'T6', 'the next one is after the highest');
  assert.equal(edition({ number: 2 }).data.event.id, 'T2', 'a number that was skipped can still be given');
  assert.deepEqual(codes(edition({ number: 5 })), ['id_taken']);
  // A deleted edition keeps its number.
  assert.equal(server.post('saveEvent', { id: 'T2', name: 'Torneo', date: '2026-12-20', seats: seats(ids), games: [], active: false }, KEY).data.event.active, false);
  assert.deepEqual(codes(edition({ number: 2 })), ['id_taken']);
  for (const number of [0, -1, 1.5, '3', 10000]) assert.deepEqual(codes(edition({ number })), ['invalid_value'], String(number));
  // The same save sent again is the same edition, whatever number it asks for by then.
  const sent = { number: 9, token: token() };
  assert.equal(edition(sent).data.event.id, 'T9');
  assert.equal(edition(sent).data.event.id, 'T9');
  assert.equal(server.rows('Events').length, 6);
  // An edition that is there is not renumbered.
  assert.equal(server.post('saveEvent', { id: 'T1', number: 7, name: 'Torneo I', date: '2026-12-20', seats: seats(ids), games: [] }, KEY).data.event.id, 'T1');
});

test('an edition kept as E1 by the first backend reads as T1, is found as T1, and its plays are of T1', () => {
  const tabs = { ...seedToTabs(seed()), ...emptyTabs() };
  tabs.People.push(['P1', 'Ant', 'red', true, '', ''], ['P2', 'Aylo', 'green', true, '', '']);
  tabs.Events.push(['E1', 'Torneo I', '2026-12-20', 'P1:red | P2:green', '', false, true, '']);
  tabs.Plays.push(['M1', GAMES[0], '2026-12-20', 'E1', 'P1::1:2 | P2::2:1', '', 'manual', '', true, '', '', '']);
  const server = loadBackend({ tabs, properties: { SPREADSHEET_ID: 'x', WRITE_KEY: KEY } });
  const read = server.get('getTournament');
  assert.deepEqual(read.errors, []);
  assert.deepEqual([read.data.events[0].id, read.data.plays[0].eventId], ['T1', 'T1']);
  const ids = { Ant: 'P1', Aylo: 'P2' };
  // Saved by its new name, and by the old one from a phone that read it before: the same row.
  for (const id of ['T1', 'E1']) assert.equal(server.post('saveEvent', { id, name: 'T1', date: '2026-12-20', seats: seats(ids), games: [], closed: true }, KEY).data.event.id, 'T1');
  assert.equal(server.rows('Events').length, 2);
  for (const eventId of ['T1', 'E1']) {
    const play = server.post('savePlay', { gameId: GAMES[0], date: '2026-12-20', eventId, results: results(ids, [['Ant', 1, 2], ['Aylo', 2, 1]]), token: token() }, KEY);
    assert.equal(play.data.play.eventId, 'T1', JSON.stringify(play.errors));
  }
  assert.equal(server.post('saveEvent', { name: 'Torneo II', date: '2027-01-02', seats: seats(ids), games: [], token: token() }, KEY).data.event.id, 'T2', 'the next number counts the old ones');
  assert.deepEqual(codes(server.post('saveEvent', { name: 'Otro', number: 1, date: '2027-01-02', seats: seats(ids), games: [], token: token() }, KEY)), ['id_taken']);
});
