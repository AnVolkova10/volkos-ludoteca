import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSeed } from '../scripts/import/build.mjs';
import { seedToTabs } from '../scripts/lib/tabs.mjs';
import { loadBackend } from './backend/harness.mjs';
import { corrections, exported } from './fixtures/miniExport.mjs';

// Saving (apps-script/Write.gs and the POST door of Router.gs): who may save, what fits in each field, and that a
// save touches only the cells it names.

const KEY = 'the-key';
const seed = () => buildSeed(exported(), corrections()).seed;
const backend = (options = {}) => loadBackend({ tabs: seedToTabs(seed()), properties: { SPREADSHEET_ID: 'x', WRITE_KEY: KEY }, ...options });
const gameOf = (server, id) => server.get('getBootstrap').data.games.find(game => game.id === id);
const codes = answer => answer.errors.map(issue => issue.code);

test('without a key in the script nothing is saved: an empty key is never open', () => {
  for (const properties of [{ SPREADSHEET_ID: 'x' }, { SPREADSHEET_ID: 'x', WRITE_KEY: '' }]) {
    const server = loadBackend({ tabs: seedToTabs(seed()), properties });
    for (const key of [undefined, '', 'anything']) {
      const answer = server.post('updateGame', { id: 1, changes: { score: 9 } }, key);
      assert.equal(answer.ok, false);
      assert.deepEqual(codes(answer), ['writes_closed']);
    }
    assert.deepEqual(server.writes('Games'), []);
  }
});

test('a missing or a wrong key is refused, with no data and nothing written', () => {
  const server = backend();
  for (const key of [undefined, '', 'the-key ', 'THE-KEY', 0, null, true, ['the-key']]) {
    const answer = server.post('updateGame', { id: 1, changes: { score: 9 } }, key);
    assert.equal(answer.ok, false, String(key));
    assert.equal(answer.data, null);
    assert.deepEqual(codes(answer), ['unauthorized']);
  }
  assert.deepEqual(server.writes('Games'), []);
  assert.equal(server.locks.taken, 0, 'a refused request never takes the lock');
});

test('checkKey says whether the key lets this device edit, and reads never ask for one', () => {
  const server = backend();
  assert.deepEqual(server.post('checkKey', {}, KEY).data, { accepted: true });
  assert.deepEqual(codes(server.post('checkKey', {}, 'no')), ['unauthorized']);
  assert.equal(server.get('getBootstrap').ok, true);
  assert.deepEqual(server.opened, ['x'], 'checkKey does not open the spreadsheet');
});

test('a body that is not JSON, or has no action, is refused', () => {
  const server = backend();
  assert.deepEqual(codes(server.postRaw('not json')), ['invalid_json']);
  assert.deepEqual(codes(server.postRaw('null')), ['invalid_json']);
  assert.deepEqual(codes(server.postRaw(JSON.stringify({ key: KEY }))), ['missing_action']);
});

test('updateGame changes the cells it names, stamps updatedAt and answers the game as it reads now', () => {
  const server = backend();
  const before = gameOf(server, 1);
  const answer = server.post('updateGame', { id: 1, changes: { score: 9, light: true, gameType: ['Party', 'Puzzle'], age: '10+', heldBy: 'Lu' } }, KEY);
  assert.equal(answer.ok, true);
  assert.deepEqual(answer.data.changed.sort(), ['age', 'gameType', 'heldBy', 'light', 'score']);
  const after = answer.data.game;
  assert.equal(after.values.score, 9);
  assert.equal(after.values.light, true);
  assert.deepEqual(after.values.gameType, ['Party', 'Puzzle']);
  assert.equal(after.values.age, '10+');
  assert.equal(after.values.heldBy, 'Lu');
  assert.notEqual(after.updatedAt, before.updatedAt);
  assert.ok(!Number.isNaN(Date.parse(after.updatedAt)));
  // Everything else is as it was, in this game and in the others.
  assert.deepEqual({ ...after, updatedAt: '', values: { ...after.values, score: 8, light: false, gameType: ['Strategy'], age: '8+', heldBy: '' } }, { ...before, updatedAt: '' });
  assert.deepEqual(gameOf(server, 1), after, 'a fresh read gives the same game');
  assert.deepEqual(gameOf(server, 2), gameOf(backend(), 2));
  assert.equal(server.writes('Games').length, 6, 'five cells and updatedAt');
  assert.deepEqual(server.locks, { taken: 1, released: 1 });
});

test('a save that changes nothing writes nothing and keeps updatedAt', () => {
  const server = backend();
  const before = gameOf(server, 1);
  const answer = server.post('updateGame', { id: 1, changes: { score: 8, light: false, gameType: ['Strategy'], heldBy: '' } }, KEY);
  assert.equal(answer.ok, true);
  assert.deepEqual(answer.data.changed, []);
  assert.deepEqual(answer.data.game, before);
  assert.deepEqual(server.writes('Games'), []);
});

test('null empties a number or a select: not loaded, never 0', () => {
  const server = backend();
  const answer = server.post('updateGame', { id: 1, changes: { score: null, age: null, replay: 0 } }, KEY);
  assert.equal(answer.ok, true);
  assert.equal(answer.data.game.values.score, null);
  assert.equal(answer.data.game.values.age, null);
  assert.equal(answer.data.game.values.replay, 0, 'zero is a value');
  const header = server.rows('Games')[0];
  assert.equal(server.rows('Games')[1][header.indexOf('score')], '');
  // An emptied number cell is not made plain text: the next number written there must stay a number.
  assert.equal(server.formats('Games').get(`2:${header.indexOf('score') + 1}`), undefined);
  assert.equal(server.formats('Games').get(`2:${header.indexOf('age') + 1}`), undefined);
});

test('text goes into a plain-text cell, so Sheets cannot turn it into a date or a number', () => {
  const server = backend();
  server.post('updateGame', { id: 1, changes: { designer: '12/3', age: '10+', score: 3 } }, KEY);
  const header = server.rows('Games')[0];
  const formats = server.formats('Games');
  assert.equal(formats.get(`2:${header.indexOf('designer') + 1}`), '@');
  assert.equal(formats.get(`2:${header.indexOf('age') + 1}`), '@');
  assert.equal(formats.get(`2:${header.indexOf('updatedAt') + 1}`), '@');
  assert.equal(formats.get(`2:${header.indexOf('score') + 1}`), undefined, 'a number stays a number');
  assert.equal(gameOf(server, 1).values.designer, '12/3');
});

test('one value that does not fit and nothing is written', () => {
  const cases = [
    [{ score: 11 }, 'invalid_value'], [{ score: -1 }, 'invalid_value'], [{ score: 7.5 }, 'invalid_value'], [{ score: '8' }, 'invalid_value'],
    [{ complexity: 2.25 }, 'invalid_value'], [{ complexity: 5.5 }, 'invalid_value'], [{ minPlayers: 0 }, 'invalid_value'],
    [{ light: 'yes' }, 'invalid_value'], [{ age: '9+' }, 'invalid_value'], [{ age: '' }, 'invalid_value'],
    [{ gameType: ['Strategy', 'Nope'] }, 'invalid_value'], [{ gameType: 'Strategy' }, 'invalid_value'], [{ gameType: ['Party', 'Party'] }, 'invalid_value'],
    [{ manual: 'javascript:alert(1)' }, 'invalid_value'], [{ manual: 'example.com' }, 'invalid_value'], [{ designer: 5 }, 'invalid_value'],
    [{ name: '   ' }, 'invalid_value'], [{ active: 'no' }, 'invalid_value'],
    [{ id: 99 }, 'unknown_field'], [{ updatedAt: 'x' }, 'unknown_field'], [{ addedAt: 'x' }, 'unknown_field'], [{ nope: 1 }, 'unknown_field'],
  ];
  for (const [changes, code] of cases) {
    const server = backend();
    const answer = server.post('updateGame', { id: 1, changes: { replay: 9, ...changes } }, KEY);
    assert.equal(answer.ok, false, JSON.stringify(changes));
    assert.equal(answer.data, null);
    assert.deepEqual(codes(answer), [code], JSON.stringify(changes));
    assert.deepEqual(server.writes('Games'), [], `nothing written for ${JSON.stringify(changes)}`);
  }
});

test('values that fit: halves in complexity, any whole minutes, a link or «-», an empty list', () => {
  const server = backend();
  const answer = server.post('updateGame', { id: 2, changes: { complexity: 4.5, minutes: 12, companionApp: '-', manual: '', extras: [], name: '  New Name ', emoji: '🎯', active: false, relatedChecked: false } }, KEY);
  assert.equal(answer.ok, true, JSON.stringify(answer.errors));
  const game = answer.data.game;
  assert.equal(game.values.complexity, 4.5);
  assert.equal(game.values.minutes, 12);
  assert.equal(game.values.companionApp, '-');
  assert.equal(game.values.manual, '');
  assert.deepEqual(game.values.extras, []);
  assert.equal(game.name, 'New Name');
  assert.equal(game.emoji, '🎯');
  assert.equal(game.active, false);
  assert.equal(game.relatedChecked, false);
});

test('a game that does not exist, or a request without its parts, is refused', () => {
  const server = backend();
  assert.deepEqual(codes(server.post('updateGame', { id: 99, changes: { score: 1 } }, KEY)), ['game_not_found']);
  assert.deepEqual(codes(server.post('updateGame', { id: '1', changes: { score: 1 } }, KEY)), ['invalid_payload']);
  assert.deepEqual(codes(server.post('updateGame', { id: 1 }, KEY)), ['invalid_payload']);
  assert.deepEqual(codes(server.post('updateGame', { id: 1, changes: [] }, KEY)), ['invalid_payload']);
  assert.deepEqual(server.writes('Games'), []);
});

test('the columns are found by their header, wherever they are', () => {
  const tabs = seedToTabs(seed());
  // The id column last, and one column nobody knows in the middle.
  tabs.Games = tabs.Games.map((row, index) => [...row.slice(1, 5), index === 0 ? 'scribble' : 'x', ...row.slice(5), row[0]]);
  const server = loadBackend({ tabs, properties: { SPREADSHEET_ID: 'x', WRITE_KEY: KEY } });
  const answer = server.post('updateGame', { id: 3, changes: { score: 10 } }, KEY);
  assert.equal(answer.ok, true);
  assert.equal(answer.data.game.values.score, 10);
  assert.equal(answer.data.game.name, 'Third');
  assert.equal(server.rows('Games')[3][4], 'x', 'the unknown column is left alone');
  assert.deepEqual(codes(server.post('updateGame', { id: 3, changes: { scribble: 'y' } }, KEY)), ['unknown_field']);
});

test('while another save holds the lock, this one answers busy and writes nothing', () => {
  const server = backend({ busy: true });
  const answer = server.post('updateGame', { id: 1, changes: { score: 1 } }, KEY);
  assert.deepEqual(codes(answer), ['busy']);
  assert.deepEqual(server.writes('Games'), []);
});

test('the lock is released when a save is refused, and when the script breaks', () => {
  const server = backend();
  server.post('updateGame', { id: 1, changes: { score: 99 } }, KEY);
  assert.deepEqual(server.locks, { taken: 1, released: 1 });
  const broken = loadBackend({ tabs: { ...seedToTabs(seed()), Games: [['id']] }, properties: { SPREADSHEET_ID: 'x', WRITE_KEY: KEY } });
  broken.run('findRowById = function () { throw new Error("boom"); }');
  assert.deepEqual(codes(broken.post('updateGame', { id: 1, changes: { score: 1 } }, KEY)), ['internal_error']);
  assert.deepEqual(broken.locks, { taken: 1, released: 1 });
});

test('updateRelated changes a related product: its state with one touch', () => {
  const server = backend();
  const answer = server.post('updateRelated', { id: 1, changes: { status: 'Owned', note: 'llegó', year: null } }, KEY);
  assert.equal(answer.ok, true, JSON.stringify(answer.errors));
  assert.deepEqual(answer.data.related, { id: 1, gameId: 1, category: 'Expansions', name: 'eL PriMeRo: More', year: null, status: 'Owned', note: 'llegó', link: '', order: 1 });
  assert.deepEqual(server.get('getBootstrap').data.related[0], answer.data.related);
  assert.deepEqual(server.get('getBootstrap').data.related[1], seed().related[1], 'the other one is as it was');
});

test('updateRelated refuses what does not fit, and the id and the game cannot be changed', () => {
  const cases = [
    [{ status: 'Lost' }, 'invalid_value'], [{ category: 'Toys' }, 'invalid_value'], [{ name: '' }, 'invalid_value'], [{ year: '2020' }, 'invalid_value'],
    [{ link: 'ftp://x' }, 'invalid_value'], [{ note: 3 }, 'invalid_value'], [{ order: 1.5 }, 'invalid_value'],
    [{ gameId: 2 }, 'unknown_field'], [{ id: 9 }, 'unknown_field'],
  ];
  for (const [changes, code] of cases) {
    const server = backend();
    const answer = server.post('updateRelated', { id: 2, changes: { note: 'x', ...changes } }, KEY);
    assert.deepEqual(codes(answer), [code], JSON.stringify(changes));
    assert.deepEqual(server.writes('Related'), []);
  }
  assert.deepEqual(codes(backend().post('updateRelated', { id: 99, changes: { note: 'x' } }, KEY)), ['related_not_found']);
});

// --- The layout of the 3D library ---

const LAYOUT_HEADER = ['kind', 'gameId', 'x', 'y', 'upright'];
const withLayoutTab = (rows = []) => loadBackend({ tabs: { ...seedToTabs(seed()), Layout: [LAYOUT_HEADER, ...rows] }, properties: { SPREADSHEET_ID: 'x', WRITE_KEY: KEY } });
const LAYOUT = { inner: 1700, shelves: 3, spots: { 1: [40, 18, 0], 3: [2028, 360, 1] } };

test('an empty Layout tab is no layout; saveLayout writes the room and one row per box, and it reads back the same', () => {
  const server = withLayoutTab();
  assert.equal(server.get('getBootstrap').data.layout, null);
  const answer = server.post('saveLayout', LAYOUT, KEY);
  assert.equal(answer.ok, true, JSON.stringify(answer.errors));
  assert.deepEqual(answer.data.layout, LAYOUT);
  assert.deepEqual(server.get('getBootstrap').data.layout, LAYOUT);
  assert.deepEqual(server.rows('Layout'), [LAYOUT_HEADER, ['room', '', 1700, 3, ''], ['box', 1, 40, 18, false], ['box', 3, 2028, 360, true]]);
  assert.equal(server.writes('Layout').length, 1, 'the whole layout goes in one write');
  assert.deepEqual(server.writes('Games'), [], 'no game is touched');
  assert.deepEqual(server.locks, { taken: 1, released: 1 });
});

test('a new layout replaces the old one whole: a box that is no longer in it leaves no row behind', () => {
  const server = withLayoutTab([['room', '', 1700, 3, ''], ['box', 1, 40, 18, false], ['box', 2, 300, 18, false], ['box', 3, 600, 18, true]]);
  const answer = server.post('saveLayout', { inner: 1200, shelves: 5, spots: { 2: [10, 20, 1] } }, KEY);
  assert.deepEqual(answer.data.layout, { inner: 1200, shelves: 5, spots: { 2: [10, 20, 1] } });
  assert.deepEqual(server.rows('Layout').filter(row => row.some(cell => cell !== '')), [LAYOUT_HEADER, ['room', '', 1200, 5, ''], ['box', 2, 10, 20, true]]);
});

test('the columns of Layout are found by their header, and a column of someone else is left alone', () => {
  const header = ['upright', 'note', 'y', 'x', 'gameId', 'kind'];
  const server = loadBackend({ tabs: { ...seedToTabs(seed()), Layout: [header] }, properties: { SPREADSHEET_ID: 'x', WRITE_KEY: KEY } });
  assert.equal(server.post('saveLayout', LAYOUT, KEY).ok, true);
  assert.deepEqual(server.rows('Layout')[2], [false, '', 18, 40, 1, 'box']);
  assert.deepEqual(server.get('getBootstrap').data.layout, LAYOUT);
});

test('a layout that does not fit is refused, and the one that was there stays', () => {
  const before = [['room', '', 1700, 3, ''], ['box', 1, 40, 18, false]];
  const cases = [
    [{ ...LAYOUT, inner: 100 }, 'invalid_payload'], [{ ...LAYOUT, inner: 1700.5 }, 'invalid_payload'], [{ ...LAYOUT, shelves: 0 }, 'invalid_payload'], [{ ...LAYOUT, shelves: 41 }, 'invalid_payload'],
    [{ ...LAYOUT, spots: [[1, 2, 0]] }, 'invalid_payload'], [{ inner: 1700, shelves: 3 }, 'invalid_payload'],
    [{ ...LAYOUT, spots: { 99: [0, 0, 0] } }, 'game_not_found'], [{ ...LAYOUT, spots: { '1.5': [0, 0, 0] } }, 'game_not_found'],
    [{ ...LAYOUT, spots: { 1: [0, 0] } }, 'invalid_value'], [{ ...LAYOUT, spots: { 1: [-1, 0, 0] } }, 'invalid_value'], [{ ...LAYOUT, spots: { 1: [0, 0.5, 0] } }, 'invalid_value'],
    [{ ...LAYOUT, spots: { 1: [0, 0, 2] } }, 'invalid_value'], [{ ...LAYOUT, spots: { 1: [0, 999999, 0] } }, 'invalid_value'], [{ ...LAYOUT, spots: { 1: 'here' } }, 'invalid_value'],
  ];
  for (const [payload, code] of cases) {
    const server = withLayoutTab(before);
    const answer = server.post('saveLayout', payload, KEY);
    assert.equal(answer.ok, false, JSON.stringify(payload));
    assert.deepEqual(codes(answer), [code], JSON.stringify(payload));
    assert.deepEqual(server.writes('Layout'), [], `nothing written for ${JSON.stringify(payload)}`);
    assert.deepEqual(server.get('getBootstrap').data.layout, { inner: 1700, shelves: 3, spots: { 1: [40, 18, 0] } });
  }
});

test('saving a layout asks for the key, and for the tab to be there', () => {
  const server = withLayoutTab();
  assert.deepEqual(codes(server.post('saveLayout', LAYOUT, 'no')), ['unauthorized']);
  assert.deepEqual(codes(server.post('saveLayout', LAYOUT)), ['unauthorized']);
  assert.deepEqual(codes(server.get('saveLayout', { key: KEY })), ['unsupported_action']);
  assert.deepEqual(server.writes('Layout'), []);
  assert.deepEqual(codes(backend().post('saveLayout', LAYOUT, KEY)), ['missing_tab']);
  const short = loadBackend({ tabs: { ...seedToTabs(seed()), Layout: [['kind', 'gameId', 'x']] }, properties: { SPREADSHEET_ID: 'x', WRITE_KEY: KEY } });
  assert.deepEqual(codes(short.post('saveLayout', LAYOUT, KEY)), ['missing_column']);
});

test('a row of Layout that cannot be read leaves that box without a place, and the rest is read', () => {
  const server = withLayoutTab([['room', '', 1700, 3, ''], ['box', 1, 40, 18, false], ['box', 'x', 1, 1, false], ['box', 2, '', 5, true], ['shelf', 3, 1, 1, false]]);
  assert.deepEqual(server.get('getBootstrap').data.layout, { inner: 1700, shelves: 3, spots: { 1: [40, 18, 0] } });
  assert.equal(withLayoutTab([['box', 1, 40, 18, false]]).get('getBootstrap').data.layout, null, 'without the room there is no layout');
});
