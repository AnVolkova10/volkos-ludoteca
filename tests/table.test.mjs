import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GEAR_LIMIT, LEVEL_RULES } from '../src/domain/levels.ts';
import { loadBackend } from './backend/harness.mjs';

// The table of MUNCHKIN's counter (apps-script/Table.gs): one table, no code and no key; each phone sends its own
// numbers and is told everyone's.

const codes = answer => answer.errors.map(issue => issue.code);
const numbers = (level, gear, gender = 'female') => ({ level, gear, gender });

/** A table with these people seated. `set(name, …)` sends that person's numbers; `state(name)` is what they are told. */
function seated(names, options = {}) {
  const server = loadBackend({ properties: { SPREADSHEET_ID: 'x', WRITE_KEY: 'the-key' }, ...options });
  const tokens = {};
  let stamp = 0;
  for (const name of names) {
    const joined = server.post('tableJoin', { name, ...numbers(1, 0) });
    assert.equal(joined.ok, true, JSON.stringify(joined.errors));
    tokens[name] = joined.data.token;
  }
  const state = name => server.post('tableState', { token: tokens[name] }).data;
  const set = (name, values, more = {}) => server.post('tableSet', { token: tokens[name], game: state(name).game, stamp: (stamp += 1), ...values, ...more });
  const act = (name, what, more = {}) => server.post('tableAct', { token: tokens[name], act: what, game: state(name).game, ...more });
  const seat = (viewer, name) => state(viewer).players.find(player => player.name === name);
  return { server, tokens, state, set, act, seat };
}

test('the rules of a number are the counter\'s own', () => {
  const rules = loadBackend().config('TABLE_RULES');
  assert.deepEqual(rules, { startLevel: LEVEL_RULES.startLevel, winLevel: LEVEL_RULES.winLevel, gearLimit: GEAR_LIMIT });
});

test('sitting down asks for a name and nothing else: no key, no code, and the spreadsheet is never opened', () => {
  const server = loadBackend({ properties: { SPREADSHEET_ID: 'x', WRITE_KEY: 'the-key' } });
  assert.deepEqual(codes(server.post('tableJoin', { name: '   ' })), ['table_name']);
  const joined = server.post('tableJoin', { name: '  Volkova  ', ...numbers(4, 7, 'female') });
  assert.equal(joined.ok, true);
  assert.equal(typeof joined.data.token, 'string');
  assert.equal(joined.data.view.me, joined.data.view.players[0].id);
  assert.deepEqual(joined.data.view.players.map(({ name, level, gear, gender }) => ({ name, level, gear, gender })), [{ name: 'Volkova', level: 4, gear: 7, gender: 'female' }], 'whoever sits down brings what their phone was counting');
  assert.deepEqual(server.opened, []);
});

test('whoever has not sat down is told how many are playing, and not who', () => {
  const table = seated(['Nico', 'Juli']);
  const looking = table.server.post('tableState', {}).data;
  assert.equal(looking.me, '');
  assert.equal(looking.count, 2);
  assert.deepEqual(looking.players, [], 'the names of those at the table are for the table');
  assert.equal(/Nico|Juli/.test(JSON.stringify(looking)), false);
  assert.equal(JSON.stringify(table.state('Nico')).includes(table.tokens.Juli), false, 'and nobody is ever told another phone\'s token');
});

test('the table holds six', () => {
  const table = seated(['Ana', 'Beto', 'Caro', 'Dani', 'Eli']);
  assert.equal(table.server.post('tableJoin', { name: 'Fede' }).ok, true);
  assert.deepEqual(codes(table.server.post('tableJoin', { name: 'Gabi' })), ['table_full']);
});

test('a name already at the table is that person coming back from another phone: the seat and its numbers are theirs, and the old phone is nobody', () => {
  const table = seated(['Volkova', 'Nico']);
  table.set('Volkova', numbers(7, 10));
  const back = table.server.post('tableJoin', { name: 'volkova', ...numbers(1, 0) });
  assert.equal(back.ok, true);
  assert.equal(back.data.back, true, 'the phone is told it took a seat that was there');
  assert.notEqual(back.data.token, table.tokens.Volkova);
  assert.deepEqual(back.data.view.players.map(({ name, level, gear }) => ({ name, level, gear })), [{ name: 'Volkova', level: 7, gear: 10 }, { name: 'Nico', level: 1, gear: 0 }], 'no second Volkova, and the numbers are the seat\'s, not the new phone\'s');
  assert.equal(table.state('Volkova').me, '', 'the phone that held the seat is told it is nobody');
  // The new phone's clock may run behind the old one's: its numbers are taken all the same.
  assert.equal(table.server.post('tableSet', { token: back.data.token, game: back.data.view.game, stamp: 1, ...numbers(8, 10) }).data.players[0].level, 8);
});

test('a phone that already sat down keeps its seat: by its token, or by the number of a join whose answer was lost', () => {
  const server = loadBackend();
  const nonce = 'abcdefghij0123456789';
  const first = server.post('tableJoin', { name: 'Volkova', nonce });
  const again = server.post('tableJoin', { name: 'Volkova', nonce });
  assert.equal(again.ok, true, 'the same join sent twice is one player, not a name already taken');
  assert.equal(again.data.token, first.data.token);
  const back = server.post('tableJoin', { name: 'Someone else', token: first.data.token });
  assert.equal(back.data.view.players.length, 1);
  assert.equal(back.data.view.players[0].name, 'Volkova');
});

test('each phone sends its own numbers, and everyone is told', () => {
  const table = seated(['Volkova', 'Nico']);
  assert.equal(table.set('Nico', numbers(8, 13, 'male')).ok, true);
  assert.deepEqual(table.seat('Volkova', 'Nico'), { id: table.seat('Volkova', 'Nico').id, name: 'Nico', level: 8, gear: 13, gender: 'male' });
  assert.deepEqual(numbers(table.seat('Nico', 'Volkova').level, table.seat('Nico', 'Volkova').gear), numbers(1, 0), 'and nobody else\'s numbers move');
});

test('numbers that arrive late, twice or for a game that is over change nothing', () => {
  const table = seated(['Volkova', 'Nico']);
  const token = table.tokens.Volkova;
  const game = table.state('Volkova').game;
  table.server.post('tableSet', { token, game, stamp: 10, ...numbers(5, 4) });
  table.server.post('tableSet', { token, game, stamp: 9, ...numbers(2, 0) });
  assert.equal(table.seat('Nico', 'Volkova').level, 5, 'an older send that arrives after a newer one is not taken');
  const before = table.state('Nico').v;
  table.server.post('tableSet', { token, game, stamp: 11, ...numbers(5, 4) });
  assert.equal(table.state('Nico').v, before, 'the same numbers again do not stir the table');
  table.act('Nico', 'restart');
  table.server.post('tableSet', { token, game, stamp: 12, ...numbers(9, 20) });
  assert.equal(table.seat('Nico', 'Volkova').level, 1, 'numbers sent for the game before the new one are not taken');
});

test('numbers the counter could not show are not taken', () => {
  const table = seated(['Volkova', 'Nico']);
  for (const bad of [numbers(0, 3), numbers(11, 3), numbers(4, -1), numbers(4, 100), numbers(4.5, 3), numbers('4', 3), numbers(4, 3, 'other'), { level: 4 }]) table.set('Volkova', bad);
  assert.deepEqual(numbers(table.seat('Nico', 'Volkova').level, table.seat('Nico', 'Volkova').gear), numbers(1, 0));
});

test('a new game puts everyone back at the start, keeps them seated and their gender, and is one even if two ask at once', () => {
  const table = seated(['Volkova', 'Nico']);
  table.set('Volkova', numbers(10, 12));
  table.set('Nico', numbers(7, 9, 'male'));
  const game = table.state('Nico').game;
  assert.equal(table.server.post('tableAct', { token: table.tokens.Nico, act: 'restart', game }).data.game, game + 1);
  assert.equal(table.server.post('tableAct', { token: table.tokens.Volkova, act: 'restart', game }).data.game, game + 1, 'the second, sent for the game that was already over, starts nothing');
  assert.deepEqual(table.state('Nico').players.map(({ name, level, gear, gender }) => ({ name, level, gear, gender })), [{ name: 'Volkova', level: 1, gear: 0, gender: 'female' }, { name: 'Nico', level: 1, gear: 0, gender: 'male' }]);
});

test('anyone seated can leave, or take out someone who is no longer there; who is out is nobody again', () => {
  const table = seated(['Volkova', 'Nico', 'Juli']);
  const juli = table.seat('Volkova', 'Juli').id;
  assert.equal(table.act('Nico', 'drop', { player: juli }).ok, true);
  assert.deepEqual(table.state('Volkova').players.map(player => player.name), ['Volkova', 'Nico']);
  assert.equal(table.state('Juli').me, '', 'the phone that was taken out is told it is nobody');
  assert.deepEqual(table.state('Juli').players, [], 'and no longer who is playing');
  assert.equal(table.set('Juli', numbers(9, 9)).data.me, '');
  assert.equal(table.act('Nico', 'leave').data.me, '');
  assert.deepEqual(table.state('Volkova').players.map(player => player.name), ['Volkova']);
  assert.deepEqual(codes(table.act('Volkova', 'dance')), ['unsupported_action']);
});

test('a phone that already has the table is told only that nothing changed', () => {
  const table = seated(['Volkova', 'Nico']);
  const view = table.state('Volkova');
  assert.deepEqual(Object.keys(table.server.post('tableState', { token: table.tokens.Volkova, v: view.v, me: view.me }).data).sort(), ['now', 'same', 'v']);
  table.set('Nico', numbers(3, 2));
  assert.equal(table.server.post('tableState', { token: table.tokens.Volkova, v: view.v, me: view.me }).data.same, undefined);
  // Taken out with nothing else changing: the count is new, so the phone hears about it.
  table.act('Nico', 'drop', { player: view.me });
  assert.equal(table.server.post('tableState', { token: table.tokens.Volkova, v: view.v, me: view.me }).data.me, '');
});

test('asking for the table is answered from the cache, and a change is read from the property', () => {
  const table = seated(['Volkova', 'Nico']);
  const before = table.server.propertyReads();
  for (let ask = 0; ask < 20; ask++) table.state('Volkova');
  assert.equal(table.server.propertyReads(), before, 'twenty questions and not one property read');
  table.server.emptyCache();
  table.state('Volkova');
  table.state('Volkova');
  assert.equal(table.server.propertyReads(), before + 1, 'after the cache is emptied, one read brings it back');
});

test('a table nobody touched for hours is empty for whoever comes next', () => {
  const table = seated(['Volkova', 'Nico']);
  const old = table.state('Volkova');
  table.server.run('TABLE_LIMITS.idleHours = -1');
  const now = table.server.post('tableState', { token: table.tokens.Volkova, v: old.v, me: old.me }).data;
  assert.deepEqual(now.players, []);
  assert.equal(now.me, '');
  const next = table.server.post('tableJoin', { name: 'Juli' });
  assert.deepEqual(next.data.view.players.map(player => player.name), ['Juli']);
  assert.equal(next.data.view.game > old.game, true, 'and it is another game');
});

test('BLEFF and the collection are left as they were: the table has actions of its own', () => {
  const server = loadBackend({ properties: { SPREADSHEET_ID: 'x', WRITE_KEY: 'the-key' } });
  server.post('tableJoin', { name: 'Volkova' });
  assert.deepEqual(Object.keys(server.properties()).sort(), ['SPREADSHEET_ID', 'TABLE_MUNCHKIN', 'WRITE_KEY']);
  assert.deepEqual(codes(server.post('tableWhatever', {})), ['unsupported_action']);
  assert.equal(server.post('bleffCreate', { name: 'Volkova' }, 'the-key').ok, true);
  assert.deepEqual(server.opened, []);
});
