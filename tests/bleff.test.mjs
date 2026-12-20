import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadBackend } from './backend/harness.mjs';

// BLEFF (apps-script/Bleff.gs): the rules of the rulebook, who may do what, and what each phone is told.

const KEY = 'the-key';
const codes = answer => answer.errors.map(issue => issue.code);

/** A table: a room made by the first name, joined by the others. `act(name, …)` plays as that person. */
function table(names, options = {}) {
  const server = loadBackend({ properties: { SPREADSHEET_ID: 'x', WRITE_KEY: KEY }, ...options });
  // The rulebook's variant for 3 or 4, off in the app: a test that is about it turns it on.
  if (options.invent) server.run('BLEFF_LIMITS.inventUpTo = 4');
  const made = server.post('bleffCreate', { name: names[0] }, KEY);
  assert.equal(made.ok, true, JSON.stringify(made.errors));
  const code = made.data.view.code;
  const tokens = { [names[0]]: made.data.token };
  for (const name of names.slice(1)) tokens[name] = server.post('bleffJoin', { code, name }).data.token;
  const state = name => server.post('bleffState', { code, token: tokens[name] }).data;
  const act = (name, what, more = {}) => server.post('bleffAct', { code, token: tokens[name], act: what, round: state(name).round, ...more });
  const idOf = name => state(names[0]).players.find(player => player.name === name).id;
  const scores = () => Object.fromEntries(state(Object.keys(tokens)[0]).players.map(player => [player.name, player.score]));
  return { server, code, tokens, state, act, idOf, scores };
}

/** Plays a round up to the vote: the coordinator's word, what each one writes, and the reading. */
function upToVote(game, coord, written, { correct = [], bluff = 'Invented by the coordinator' } = {}) {
  assert.equal(game.act(coord, 'word', { word: 'ZANGOLOTINO', truth: 'The true meaning', bluff }).ok, true);
  for (const [name, text] of Object.entries(written)) assert.equal(game.act(name, 'write', { text }).ok, true);
  game.act(coord, 'close');
  const handed = game.state(coord).reading;
  const marked = handed.filter(entry => correct.some(name => written[name] === entry.text)).map(entry => entry.id);
  game.act(coord, 'openVote', { correct: marked });
}

/** The id of the definition with that text, as the voter sees it. */
const entryWith = (game, voter, text) => game.state(voter).reading.find(entry => entry.text === text).id;

test('making a room asks for the key; joining and playing do not, and never open the spreadsheet', () => {
  const server = loadBackend({ properties: { SPREADSHEET_ID: 'x', WRITE_KEY: KEY } });
  assert.deepEqual(codes(server.post('bleffCreate', { name: 'Ángela' })), ['unauthorized']);
  assert.deepEqual(codes(server.post('bleffCreate', { name: 'Ángela' }, 'no')), ['unauthorized']);
  const made = server.post('bleffCreate', { name: 'Ángela' }, KEY);
  assert.equal(made.ok, true);
  assert.match(made.data.view.code, /^[A-Z]{4}$/);
  const joined = server.post('bleffJoin', { code: made.data.view.code.toLowerCase(), name: 'Lu' });
  assert.equal(joined.ok, true, 'the code can be typed in small letters');
  assert.deepEqual(joined.data.view.players.map(player => player.name), ['Ángela', 'Lu']);
  assert.deepEqual(server.opened, [], 'BLEFF never opens the spreadsheet');
  assert.equal(JSON.stringify(joined.data).includes(made.data.token), false, 'nobody is told another player\'s token');
});

test('a room that does not exist, a token that is not of the room, a name twice and a full room are refused', () => {
  const game = table(['A', 'B', 'C']);
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: 'ZZZZ', name: 'D' })), ['bleff_no_room']);
  assert.deepEqual(codes(game.server.post('bleffState', { code: game.code, token: 'nope' })), ['bleff_no_room']);
  assert.deepEqual(codes(game.server.post('bleffState', { code: game.code })), ['bleff_no_room']);
  assert.deepEqual(codes(game.server.post('bleffAct', { code: game.code, token: '', act: 'start' })), ['bleff_no_room']);
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: ' b ' })), ['bleff_name_taken']);
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: '   ' })), ['bleff_name']);
  for (const name of ['D', 'E', 'F', 'G', 'H']) assert.equal(game.server.post('bleffJoin', { code: game.code, name }).ok, true);
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: 'I' })), ['bleff_full']);
});

test('coming back with the token is the same player, not a new one', () => {
  const game = table(['A', 'B', 'C']);
  const back = game.server.post('bleffJoin', { code: game.code, token: game.tokens.B, name: 'whatever' });
  assert.equal(back.data.view.me, game.idOf('B'));
  assert.equal(back.data.view.players.length, 3);
});

test('only whoever made the room starts it, and it takes three', () => {
  const two = table(['A', 'B']);
  assert.deepEqual(codes(two.act('A', 'start')), ['bleff_few']);
  const game = table(['A', 'B', 'C']);
  game.act('B', 'start');
  assert.equal(game.state('A').phase, 'lobby');
  game.act('A', 'start');
  const state = game.state('B');
  assert.equal(state.phase, 'word');
  assert.equal(state.coord, game.idOf('A'));
  assert.equal(state.variant, false, 'the coordinator does not invent a definition, with three either');
});

test('before the reveal no phone is told who wrote what, and only the coordinator is told the true one', () => {
  const game = table(['A', 'B', 'C', 'D', 'E']);
  game.act('A', 'start');
  assert.equal(game.state('A').variant, false);
  game.act('A', 'word', { word: 'ZANGOLOTINO', truth: 'The true meaning' });
  assert.equal(game.state('B').word, 'ZANGOLOTINO');
  game.act('B', 'write', { text: 'From B' });
  game.act('C', 'write', { text: 'From C' });
  game.act('D', 'write', { text: 'From D' });
  const leaks = text => ['The true meaning', 'From B', 'From C', 'From D'].filter(secret => text.includes(secret));

  // Writing: each one sees only their own.
  assert.deepEqual(leaks(JSON.stringify(game.state('C'))), ['From C']);
  assert.deepEqual(leaks(JSON.stringify(game.state('E'))), []);
  assert.deepEqual(leaks(JSON.stringify(game.state('A'))), ['The true meaning']);
  assert.deepEqual(game.state('E').wrote.sort(), [game.idOf('B'), game.idOf('C'), game.idOf('D')].sort(), 'who has handed in is public');

  // Reading: only on the coordinator's phone, everything handed in and the true one among them, with no names.
  game.act('A', 'close');
  assert.deepEqual(Object.keys(game.state('A').reading[0]).sort(), ['id', 'text']);
  assert.deepEqual(game.state('A').reading.map(entry => entry.text).sort(), ['From B', 'From C', 'From D', 'The true meaning']);
  assert.equal(game.state('B').reading, undefined);
  assert.deepEqual(leaks(JSON.stringify(game.state('B'))), ['From B']);

  // Voting: everyone sees the same list in the same order, with no author and no mark on the true one.
  game.act('A', 'openVote');
  const lists = ['A', 'B', 'C', 'D', 'E'].map(name => game.state(name).reading);
  for (const list of lists) assert.deepEqual(list, lists[0]);
  assert.deepEqual(Object.keys(lists[0][0]).sort(), ['id', 'text']);
  for (const name of ['B', 'C', 'D', 'E']) {
    const state = game.state(name);
    assert.equal(state.truth, undefined);
    assert.equal(state.result, undefined);
    assert.equal(state.canVote, name === 'B', 'only whoever\'s turn it is can vote');
  }
  assert.equal(game.state('A').canVote, false, 'the coordinator does not vote');
  // A vote is said aloud: everyone sees who voted what, as it is cast.
  assert.equal(game.state('C').turn, game.idOf('B'), 'B sits after the coordinator: B votes first');
  game.act('B', 'vote', { entry: entryWith(game, 'B', 'From C') });
  const seenByC = game.state('C');
  assert.deepEqual(seenByC.voted, [game.idOf('B')]);
  assert.deepEqual(seenByC.ballots, [{ by: game.idOf('B'), entry: entryWith(game, 'C', 'From C') }]);
  assert.deepEqual([seenByC.turn, seenByC.canVote, seenByC.myVote], [game.idOf('C'), true, '']);
  assert.equal(game.state('B').myVote, entryWith(game, 'B', 'From C'));
});

test('what is handed in is kept with a capital first and no full stop at the end, the card\'s definition too', () => {
  const game = table(['A', 'B', 'C', 'D']);
  game.act('A', 'start');
  game.act('A', 'word', { word: 'zangolotino', truth: 'muchacho que se hace el niño.' });
  game.act('B', 'write', { text: 'pájaro de las sierras' });
  game.act('C', 'write', { text: 'Guiso espeso de zapallo...' });
  game.act('D', 'write', { text: '  ¿quién   sabe?  ' });
  assert.equal(game.state('B').mine, 'Pájaro de las sierras');
  game.act('A', 'close');
  assert.deepEqual(game.state('A').reading.map(entry => entry.text).sort(), ['Guiso espeso de zapallo', 'Muchacho que se hace el niño', 'Pájaro de las sierras', '¿Quién sabe?'], 'four to read: no invention from the coordinator');
  assert.equal(game.state('B').word, 'zangolotino', 'the word is left as it was typed');
});

test('the word goes first, and its true definition is copied while the others write', () => {
  const game = table(['A', 'B', 'C']);
  game.act('A', 'start');
  assert.deepEqual(codes(game.act('A', 'word', { word: '  ' })), ['bleff_word']);
  assert.equal(game.act('A', 'word', { word: 'ZANGOLOTINO' }).data.phase, 'writing');
  assert.equal(game.state('B').word, 'ZANGOLOTINO');
  game.act('B', 'write', { text: 'from B' });
  assert.deepEqual(codes(game.act('A', 'close')), ['bleff_truth'], 'writing does not close without the true definition');
  assert.deepEqual(codes(game.act('A', 'truth', { truth: ' . ' })), ['bleff_truth']);
  game.act('B', 'truth', { truth: 'from B, who does not coordinate' });
  assert.equal(game.state('A').truth, '');
  game.act('A', 'truth', { truth: 'the first copy' });
  game.act('A', 'truth', { truth: 'the true meaning.' });
  assert.equal(game.state('A').truth, 'The true meaning', 'it can be corrected until writing closes');
  assert.equal(JSON.stringify(game.state('B')).includes('The true meaning'), false, 'and only the coordinator is told');
  game.act('A', 'close');
  game.act('A', 'truth', { truth: 'too late' });
  assert.deepEqual(game.state('A').reading.map(entry => entry.text).sort(), ['From B', 'The true meaning']);
});

test('votes are cast one at a time, round the table from whoever sits after the coordinator', () => {
  const game = table(['A', 'B', 'C', 'D', 'E']);
  const ids = Object.fromEntries(['A', 'B', 'C', 'D', 'E'].map(name => [name, game.idOf(name)]));
  game.act('A', 'start');
  // Round 1 is voided-free: move on to a round coordinated by C, so the order wraps round the table: D, E, A, B.
  for (const coord of ['A', 'B']) {
    game.act(coord, 'word', { word: 'W', truth: 'T' });
    game.act(coord, 'close');
    game.act(coord, 'openVote');
    game.act(coord, 'reveal');
    game.act(coord, 'next');
  }
  upToVote(game, 'C', { A: 'from A', B: 'B knew it', D: 'from D', E: 'from E' }, { correct: ['B'] });
  const truth = entryWith(game, 'A', 'The true meaning');
  assert.equal(game.state('A').toVote, 3, 'D, E and A: not the coordinator, nor B, who wrote the true one');
  const turns = [];
  for (const name of ['A', 'E', 'D', 'D', 'A', 'E', 'A']) {
    const before = game.state('C').turn;
    game.act(name, 'vote', { entry: truth });
    if (game.state('C').turn !== before) turns.push(name);
  }
  assert.deepEqual(turns, ['D', 'E', 'A'], 'whoever tries out of turn is not heard');
  assert.deepEqual(game.state('B').ballots.map(ballot => ballot.by), [ids.D, ids.E, ids.A]);
  assert.equal(game.state('B').turn, '', 'everyone has voted');
});

test('the coordinator passes over a voter whose phone died, and a voter who leaves is not waited for', () => {
  const game = table(['A', 'B', 'C', 'D', 'E']);
  game.act('A', 'start');
  upToVote(game, 'A', { B: 'from B', C: 'from C', D: 'from D', E: 'from E' });
  const truth = entryWith(game, 'B', 'The true meaning');
  game.act('C', 'skip', { player: game.idOf('B') });
  assert.equal(game.state('A').turn, game.idOf('B'), 'a player does not pass anyone over');
  game.act('A', 'skip', { player: game.idOf('C') });
  assert.equal(game.state('A').turn, game.idOf('B'), 'only whoever\'s turn it is can be passed over');
  game.act('A', 'skip', { player: game.idOf('B') });
  game.act('A', 'skip', { player: game.idOf('B') });
  assert.deepEqual([game.state('A').turn, game.state('A').toVote], [game.idOf('C'), 3], 'passed over once, and one vote less to wait for');
  game.act('B', 'vote', { entry: truth });
  assert.deepEqual(game.state('A').voted, []);
  game.act('C', 'vote', { entry: truth });
  game.act('A', 'drop', { player: game.idOf('D') });
  assert.deepEqual([game.state('A').turn, game.state('A').toVote], [game.idOf('E'), 2]);
  game.act('E', 'vote', { entry: truth });
  assert.equal(game.state('A').turn, '');
  game.act('A', 'reveal');
  assert.deepEqual(game.scores(), { A: 0, B: 0, C: 2, E: 2 });
});

test('the coordinator looks the definitions over and reads them on one screen; a true one is set aside with the vote', () => {
  const game = table(['A', 'B', 'C', 'D', 'E']);
  game.act('A', 'start');
  game.act('A', 'word', { word: 'W', truth: 'the true meaning' });
  for (const [name, text] of [['B', 'B knew it'], ['C', 'from C'], ['D', 'from D'], ['E', 'from E']]) game.act(name, 'write', { text });
  game.act('A', 'close');
  const all = game.state('A').reading;
  assert.deepEqual(all.map(entry => entry.text).sort(), ['B knew it', 'From C', 'From D', 'From E', 'The true meaning'], 'everything handed in, and the card\'s');
  assert.equal(game.state('B').reading, undefined, 'nobody else sees them yet');
  const id = text => all.find(entry => entry.text === text).id;
  // The card's own definition cannot be set aside, nor can something that was not handed in.
  game.act('A', 'openVote', { correct: [id('B knew it'), id('The true meaning'), 'nothing'] });
  const voting = game.state('C');
  assert.equal(voting.phase, 'voting');
  assert.deepEqual(voting.reading.map(entry => entry.text).sort(), ['From C', 'From D', 'From E', 'The true meaning'], 'the one set aside is not among those read');
  assert.deepEqual(voting.reading, all.filter(entry => entry.text !== 'B knew it'), 'and the rest keep the order they were read in');
  assert.deepEqual(voting.aside, [game.idOf('B')], 'everyone is told who wrote the true meaning, as at the table');
  assert.equal(game.state('A').toVote, 3);
  // Two true ones: the round is void, with the vote never opened.
  const two = table(['A', 'B', 'C', 'D']);
  two.act('A', 'start');
  two.act('A', 'word', { word: 'W', truth: 'T' });
  for (const name of ['B', 'C', 'D']) two.act(name, 'write', { text: name + ' knew it' });
  two.act('A', 'close');
  two.act('A', 'openVote', { correct: two.state('A').reading.filter(entry => entry.text !== 'T' && entry.text !== 'D knew it').map(entry => entry.id) });
  assert.deepEqual([two.state('D').phase, two.state('D').result.isVoid], ['reveal', true]);
  assert.deepEqual(two.scores(), { A: 0, B: 3, C: 3, D: 0 });
});

test('the points of a round: 1 for each vote received, 2 for voting the true one, and nothing for voting your own', () => {
  const game = table(['A', 'B', 'C', 'D', 'E']);
  game.act('A', 'start');
  upToVote(game, 'A', { B: 'From B', C: 'From C', D: 'From D', E: 'From E' });
  game.act('B', 'vote', { entry: entryWith(game, 'B', 'The true meaning') }); // B +2
  game.act('C', 'vote', { entry: entryWith(game, 'C', 'From B') }); // B +1
  game.act('D', 'vote', { entry: entryWith(game, 'D', 'From D') }); // own: nothing
  game.act('E', 'vote', { entry: entryWith(game, 'E', 'From B') }); // B +1
  game.act('A', 'reveal');
  assert.deepEqual(game.scores(), { A: 0, B: 4, C: 0, D: 0, E: 0 });
  const result = game.state('E').result;
  assert.equal(result.isVoid, false);
  assert.equal(result.truth, 'The true meaning');
  const fromB = result.entries.find(entry => entry.text === 'From B');
  assert.equal(fromB.by, game.idOf('B'));
  assert.deepEqual(fromB.voters.sort(), [game.idOf('C'), game.idOf('E')].sort());
  assert.equal(result.entries.find(entry => entry.text === 'The true meaning').by, 'truth');
  assert.equal(result.gained[game.idOf('B')], 4);
});

test('the coordinator earns 3 only when nobody chose the true meaning', () => {
  const game = table(['A', 'B', 'C', 'D', 'E']);
  game.act('A', 'start');
  upToVote(game, 'A', { B: 'From B', C: 'From C', D: 'From D', E: 'From E' });
  game.act('B', 'vote', { entry: entryWith(game, 'B', 'From C') });
  game.act('C', 'vote', { entry: entryWith(game, 'C', 'From B') });
  game.act('D', 'vote', { entry: entryWith(game, 'D', 'From B') });
  game.act('E', 'vote', { entry: entryWith(game, 'E', 'From C') });
  game.act('A', 'reveal');
  assert.deepEqual(game.scores(), { A: 3, B: 2, C: 2, D: 0, E: 0 });
});

test('where the variant for three or four is on, the coordinator\'s invented definition earns its votes, unless everyone voted it', () => {
  const some = table(['A', 'B', 'C', 'D'], { invent: true });
  assert.equal(table(['A', 'B', 'C', 'D', 'E'], { invent: true }).act('A', 'start').data.variant, false, 'with five there is no invention');
  some.act('A', 'start');
  assert.deepEqual(codes(some.act('A', 'word', { word: 'W', truth: 'T' })), ['bleff_bluff']);
  upToVote(some, 'A', { B: 'From B', C: 'From C', D: 'From D' });
  some.act('B', 'vote', { entry: entryWith(some, 'B', 'Invented by the coordinator') });
  some.act('C', 'vote', { entry: entryWith(some, 'C', 'Invented by the coordinator') });
  some.act('D', 'vote', { entry: entryWith(some, 'D', 'The true meaning') });
  some.act('A', 'reveal');
  assert.deepEqual(some.scores(), { A: 2, B: 0, C: 0, D: 2 }, 'two votes for the invention; someone found the true one, so no 3');

  const all = table(['A', 'B', 'C', 'D'], { invent: true });
  all.act('A', 'start');
  upToVote(all, 'A', { B: 'From B', C: 'From C', D: 'From D' });
  for (const name of ['B', 'C', 'D']) all.act(name, 'vote', { entry: entryWith(all, name, 'Invented by the coordinator') });
  all.act('A', 'reveal');
  assert.deepEqual(all.scores(), { A: 3, B: 0, C: 0, D: 0 }, 'everyone voted the invention: only the 3');

  const mixed = table(['A', 'B', 'C', 'D'], { invent: true });
  mixed.act('A', 'start');
  upToVote(mixed, 'A', { B: 'From B', C: 'From C', D: 'From D' });
  mixed.act('B', 'vote', { entry: entryWith(mixed, 'B', 'Invented by the coordinator') });
  mixed.act('C', 'vote', { entry: entryWith(mixed, 'C', 'From B') });
  mixed.act('D', 'vote', { entry: entryWith(mixed, 'D', 'From B') });
  mixed.act('A', 'reveal');
  assert.deepEqual(mixed.scores(), { A: 4, B: 2, C: 0, D: 0 }, 'nobody found the true one (3) and one vote for the invention (1)');
});

test('a true definition handed in is set aside: 3 points, it is not read, and that player does not vote', () => {
  const game = table(['A', 'B', 'C', 'D', 'E']);
  game.act('A', 'start');
  upToVote(game, 'A', { B: 'B knew it', C: 'From C', D: 'From D', E: 'From E' }, { correct: ['B'] });
  assert.deepEqual(game.state('C').reading.map(entry => entry.text).sort(), ['From C', 'From D', 'From E', 'The true meaning']);
  assert.equal(game.state('B').canVote, false);
  assert.equal(game.state('A').toVote, 3);
  game.act('B', 'vote', { entry: entryWith(game, 'C', 'From C') });
  assert.deepEqual(game.state('A').voted, [], 'the vote of whoever was set aside is not taken');
  game.act('C', 'vote', { entry: entryWith(game, 'C', 'The true meaning') });
  game.act('D', 'vote', { entry: entryWith(game, 'D', 'From C') });
  game.act('E', 'vote', { entry: entryWith(game, 'E', 'From C') });
  game.act('A', 'reveal');
  assert.deepEqual(game.scores(), { A: 0, B: 3, C: 4, D: 0, E: 0 });
  assert.equal(game.state('D').result.entries.find(entry => entry.text === 'B knew it').aside, true);
});

test('more than one true definition handed in voids the round, and those players still get their 3', () => {
  const game = table(['A', 'B', 'C', 'D', 'E']);
  game.act('A', 'start');
  upToVote(game, 'A', { B: 'B knew it', C: 'C knew it', D: 'From D', E: 'From E' }, { correct: ['B', 'C'] });
  const state = game.state('D');
  assert.equal(state.phase, 'reveal');
  assert.equal(state.result.isVoid, true);
  assert.deepEqual(game.scores(), { A: 0, B: 3, C: 3, D: 0, E: 0 });
});

test('the next round is coordinated by the next one at the table, and the points add up', () => {
  const game = table(['A', 'B', 'C']);
  game.act('A', 'start');
  upToVote(game, 'A', { B: 'From B', C: 'From C' });
  game.act('B', 'vote', { entry: entryWith(game, 'B', 'The true meaning') });
  game.act('C', 'vote', { entry: entryWith(game, 'C', 'From B') });
  game.act('A', 'reveal');
  assert.deepEqual(game.scores(), { A: 0, B: 3, C: 0 });
  game.act('C', 'next');
  assert.equal(game.state('A').phase, 'reveal', 'only the coordinator, or whoever made the room, moves on');
  game.act('A', 'next');
  const next = game.state('A');
  assert.deepEqual([next.round, next.phase, next.coord], [2, 'word', game.idOf('B')]);
  assert.equal(next.word, '');
  assert.equal(next.result, undefined);
  upToVote(game, 'B', { A: 'From A', C: 'From C again' });
  game.act('C', 'vote', { entry: entryWith(game, 'C', 'The true meaning') });
  game.act('A', 'vote', { entry: entryWith(game, 'A', 'From C again') });
  game.act('B', 'reveal');
  assert.deepEqual(game.scores(), { A: 0, B: 3, C: 3 });
  game.act('B', 'next');
  assert.equal(game.state('A').coord, game.idOf('C'));
  game.act('C', 'word', { word: 'W', truth: 'T', bluff: 'X' });
  game.act('C', 'close');
  game.act('C', 'openVote');
  game.act('C', 'reveal');
  game.act('C', 'next');
  assert.equal(game.state('A').coord, game.idOf('A'), 'and round the table again');
});

test('what arrives twice, late, or from whoever may not, changes nothing', () => {
  const game = table(['A', 'B', 'C', 'D', 'E']);
  game.act('A', 'start');
  // Not the coordinator: cannot choose the word, close, read, open the vote or reveal.
  game.act('B', 'word', { word: 'W', truth: 'T' });
  assert.equal(game.state('A').phase, 'word');
  game.act('A', 'word', { word: 'ZANGOLOTINO', truth: 'The true meaning' });
  const version = game.state('A').v;
  game.act('A', 'word', { word: 'OTHER', truth: 'other' });
  assert.equal(game.state('B').word, 'ZANGOLOTINO', 'the word is chosen once');
  assert.equal(game.state('A').v, version);
  game.act('A', 'write', { text: 'the coordinator does not write' });
  assert.deepEqual(game.state('B').wrote, []);
  game.act('B', 'write', { text: 'first' });
  game.act('B', 'write', { text: 'Second thoughts' });
  assert.equal(game.state('B').mine, 'Second thoughts');
  assert.deepEqual(game.state('A').wrote, [game.idOf('B')], 'rewriting replaces: one definition each');
  game.act('C', 'close');
  assert.equal(game.state('A').phase, 'writing');
  game.act('A', 'close');
  game.act('C', 'write', { text: 'Too late' });
  assert.equal(game.state('C').mine, '', 'nothing is handed in after the coordinator closes');
  assert.equal(game.state('A').phase, 'reading');
  game.act('A', 'close');
  assert.equal(game.state('A').reading.length, 2, 'closing twice does not add the true definition twice');
  game.act('B', 'openVote');
  assert.equal(game.state('A').phase, 'reading');
  game.act('A', 'openVote');
  assert.deepEqual(codes(game.act('B', 'vote', { entry: 'not-an-entry' })), ['bleff_vote']);
  game.act('A', 'vote', { entry: entryWith(game, 'C', 'Second thoughts') });
  game.act('C', 'vote', { entry: entryWith(game, 'C', 'Second thoughts') });
  assert.deepEqual(game.state('A').voted, [], 'neither the coordinator nor someone out of turn votes');
  game.act('B', 'vote', { entry: entryWith(game, 'B', 'Second thoughts') });
  game.act('B', 'vote', { entry: entryWith(game, 'B', 'The true meaning') });
  assert.equal(game.state('B').myVote, entryWith(game, 'B', 'Second thoughts'), 'a vote said aloud is said: it is not changed');
  game.act('B', 'reveal');
  assert.equal(game.state('A').phase, 'voting');
  game.act('A', 'reveal');
  game.act('A', 'reveal');
  assert.deepEqual(game.scores(), { A: 3, B: 0, C: 0, D: 0, E: 0 }, 'B voted their own, nobody found the true one, and the points are added once');
  // A request of a round that is over.
  const old = game.state('A').round;
  game.act('A', 'next');
  game.server.post('bleffAct', { code: game.code, token: game.tokens.A, act: 'next', round: old });
  assert.equal(game.state('A').round, old + 1, 'a "next" that arrives twice moves on once');
});

test('whoever made the room ends the game: back to the lobby with the points at zero', () => {
  const game = table(['A', 'B', 'C']);
  game.act('A', 'start');
  upToVote(game, 'A', { B: 'From B', C: 'From C' });
  assert.equal(game.state('A').toVote, 2, 'the coordinator is told how many votes to expect');
  game.act('B', 'vote', { entry: entryWith(game, 'B', 'The true meaning') });
  game.act('A', 'reveal');
  game.act('B', 'finish');
  assert.equal(game.state('A').phase, 'reveal', 'a guest does not end the game');
  game.act('A', 'finish');
  const state = game.state('C');
  assert.deepEqual([state.phase, state.round, state.word], ['lobby', 0, '']);
  assert.deepEqual(game.scores(), { A: 0, B: 0, C: 0 });
  assert.equal(state.result, undefined);
  game.act('A', 'start');
  assert.deepEqual([game.state('B').phase, game.state('B').round], ['word', 1]);
});

test('once the game starts the room is closed, until the game is ended', () => {
  const game = table(['A', 'B', 'C']);
  game.act('A', 'start');
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: 'D' })), ['bleff_started']);
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: 'B' })), ['bleff_started'], 'not even with the name of someone who plays');
  assert.equal(game.server.post('bleffJoin', { code: game.code, token: game.tokens.B }).data.view.me, game.idOf('B'), 'whoever was in comes back with their token');
  assert.equal(game.state('A').players.length, 3);
  game.act('A', 'word', { word: 'W', truth: 'T', bluff: 'X' });
  game.act('A', 'finish');
  assert.equal(game.server.post('bleffJoin', { code: game.code, name: 'D' }).ok, true, 'back in the lobby the room is open again');
});

test('whoever made the room puts the players in order, and the first one coordinates first', () => {
  const game = table(['A', 'B', 'C', 'D']);
  const ids = Object.fromEntries(['A', 'B', 'C', 'D'].map(name => [name, game.idOf(name)]));
  const names = () => game.state('B').players.map(player => player.name).join('');
  game.act('B', 'order', { order: [ids.D, ids.C, ids.B, ids.A] });
  assert.equal(names(), 'ABCD', 'a guest does not order the table');
  for (const order of [[ids.C, ids.A], [ids.C, ids.C, ids.A, ids.B], [ids.C, ids.A, ids.B, 'p99'], 'CABD', undefined]) game.act('A', 'order', { order });
  assert.equal(names(), 'ABCD', 'an order that is not everyone, once each, is not taken');
  game.act('A', 'order', { order: [ids.C, ids.A, ids.D, ids.B] });
  game.act('A', 'order', { order: [ids.C, ids.A, ids.D, ids.B] });
  assert.equal(names(), 'CADB');
  game.act('A', 'start');
  assert.equal(game.state('A').coord, ids.C, 'the first of the list coordinates, not whoever made the room');
  game.act('A', 'order', { order: [ids.A, ids.B, ids.C, ids.D] });
  assert.equal(names(), 'CADB', 'once started the order is settled');
  // Round the table in that order: C, A, D, B, and C again.
  for (const next of ['A', 'D', 'B', 'C']) {
    const coord = game.state('A').players.find(player => player.id === game.state('A').coord).name;
    game.act(coord, 'word', { word: 'W', truth: 'T', bluff: 'X' });
    game.act(coord, 'close');
    game.act(coord, 'openVote');
    game.act(coord, 'reveal');
    game.act(coord, 'next');
    assert.equal(game.state('A').coord, ids[next]);
  }
  game.act('A', 'finish');
  game.act('A', 'start');
  assert.equal(game.state('A').coord, ids.C, 'another game starts with the first of the list again');
});

test('whoever made the room lets a player who lost their place come back in, with their points', () => {
  const game = table(['A', 'B', 'C']);
  game.act('A', 'start');
  upToVote(game, 'A', { B: 'From B', C: 'From C' });
  game.act('B', 'vote', { entry: entryWith(game, 'B', 'The true meaning') });
  game.act('C', 'vote', { entry: entryWith(game, 'C', 'From B') });
  game.act('A', 'reveal');
  const seat = game.idOf('B');
  game.act('C', 'readmit', { player: seat });
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: 'B' })), ['bleff_started'], 'a guest lets nobody in');
  game.act('A', 'readmit', { player: seat });
  assert.equal(game.state('A').readmit.player, seat);
  assert.equal(game.state('C').readmit, undefined, 'only whoever made the room is told');
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: 'C' })), ['bleff_started'], 'only the player who was let in');
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: 'Z' })), ['bleff_started']);
  const back = game.server.post('bleffJoin', { code: game.code, name: ' b ', nonce: 'abcdefghij0123456789' });
  assert.equal(back.ok, true);
  assert.equal(back.data.view.me, seat, 'the same seat');
  assert.equal(back.data.view.players.find(player => player.id === seat).score, 3, 'with its points');
  assert.equal(back.data.view.players.length, 3);
  assert.notEqual(back.data.token, game.tokens.B);
  assert.deepEqual(codes(game.server.post('bleffState', { code: game.code, token: game.tokens.B })), ['bleff_no_room'], 'the old phone is out');
  assert.equal(game.server.post('bleffJoin', { code: game.code, name: 'B', nonce: 'abcdefghij0123456789' }).data.token, back.data.token, 'the join sent again is the same player');
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: 'B' })), ['bleff_started'], 'the door closes once used');
  assert.equal(game.state('A').readmit, undefined);
  // Opened and closed by hand, and closed by itself after two minutes.
  game.act('A', 'readmit', { player: game.idOf('C') });
  game.act('A', 'readmit', { player: game.idOf('C'), open: false });
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: 'C' })), ['bleff_started']);
  game.act('A', 'readmit', { player: game.idOf('C') });
  const now = Date.now;
  try {
    Date.now = () => now() + 121_000;
    assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: 'C' })), ['bleff_started'], 'after two minutes the door is closed');
  } finally { Date.now = now; }
  assert.equal(game.server.post('bleffJoin', { code: game.code, name: 'C' }).ok, true, 'within them it is open');
});

test('whoever made the room comes back from another phone by themselves, with the key and their name', () => {
  const game = table(['A', 'B', 'C']);
  game.act('A', 'start');
  const host = game.idOf('A');
  for (const key of [undefined, '', 'no', 0, null]) assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: 'A' }, key)), ['bleff_started'], 'without the key, or with a wrong one, the room is closed');
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: 'B' }, KEY)), ['bleff_started'], 'the key gives back the maker\'s place, and no other');
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: 'Z' }, KEY)), ['bleff_started']);
  const back = game.server.post('bleffJoin', { code: game.code, name: 'a' }, KEY);
  assert.equal(back.ok, true);
  assert.deepEqual([back.data.view.me, back.data.view.host, back.data.view.players.length], [host, host, 3]);
  assert.deepEqual(codes(game.server.post('bleffState', { code: game.code, token: game.tokens.A })), ['bleff_no_room'], 'the old phone is out');
  // And goes on being who made the room: coordinates, lets others in, ends the game.
  game.tokens.A = back.data.token;
  assert.equal(game.act('A', 'word', { word: 'W', truth: 'T', bluff: 'X' }).data.phase, 'writing');
  game.act('A', 'finish');
  assert.equal(game.state('B').phase, 'lobby');
});

test('taking a player out: only whoever made the room, or the player themselves; a round without its coordinator starts again', () => {
  const game = table(['A', 'B', 'C', 'D']);
  game.act('A', 'start');
  upToVote(game, 'A', { B: 'From B', C: 'From C', D: 'From D' });
  game.act('B', 'drop', { player: game.idOf('C') });
  assert.equal(game.state('A').players.length, 4, 'a guest does not take another out');
  const ids = { A: game.idOf('A'), B: game.idOf('B'), C: game.idOf('C'), D: game.idOf('D') };
  game.act('A', 'drop', { player: ids.D });
  assert.deepEqual(codes(game.server.post('bleffState', { code: game.code, token: game.tokens.D })), ['bleff_no_room']);
  assert.equal(game.state('B').reading.some(entry => entry.text === 'From D'), false, 'what they wrote goes with them');
  // The coordinator leaves: the next one coordinates a fresh round, and the room is theirs.
  game.act('A', 'drop', { player: ids.A });
  const state = game.state('B');
  assert.deepEqual([state.phase, state.coord, state.host], ['word', ids.B, ids.B]);
  assert.equal(state.players.length, 2);
  game.act('B', 'drop', { player: ids.B });
  assert.equal(game.server.post('bleffAct', { code: game.code, token: game.tokens.C, act: 'drop', player: ids.C }).data.gone, true);
  assert.equal(Object.keys(game.server.properties()).some(key => key.startsWith('BLEFF_')), false, 'an empty room is deleted');
});

test('a phone that already has the latest state is told only that; and the room survives an emptied cache', () => {
  const game = table(['A', 'B', 'C']);
  const state = game.state('B');
  const again = game.server.post('bleffState', { code: game.code, token: game.tokens.B, v: state.v }).data;
  assert.equal(again.same, true);
  assert.equal(again.players, undefined);
  game.act('A', 'start');
  assert.equal(game.server.post('bleffState', { code: game.code, token: game.tokens.B, v: state.v }).data.phase, 'word');
  game.server.emptyCache();
  assert.equal(game.state('B').phase, 'word');
});

test('asking for the state reads no property while the cache has the room, and one when it was emptied', () => {
  const game = table(['A', 'B', 'C']);
  const before = game.server.propertyReads();
  for (let index = 0; index < 50; index++) game.state('B');
  assert.equal(game.server.propertyReads(), before, 'From the cache');
  game.server.emptyCache();
  for (let index = 0; index < 50; index++) game.state('B');
  assert.equal(game.server.propertyReads(), before + 1, 'one read puts the room back in the cache');
});

test('a join that is sent again, because its answer was lost, is the same player', () => {
  const game = table(['A', 'B']);
  const nonce = 'abcdefghij0123456789';
  const first = game.server.post('bleffJoin', { code: game.code, name: 'C', nonce });
  const second = game.server.post('bleffJoin', { code: game.code, name: 'C', nonce });
  assert.equal(second.ok, true);
  assert.equal(second.data.token, first.data.token);
  assert.equal(second.data.view.players.length, 3);
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: 'C', nonce: 'another0123456789abc' })), ['bleff_name_taken'], 'someone else with that name is still refused');
  assert.deepEqual(codes(game.server.post('bleffJoin', { code: game.code, name: 'C', nonce: 'short' })), ['bleff_name_taken'], 'a number too short to be one is not taken');
  const seen = JSON.stringify(game.server.post('bleffState', { code: game.code, token: game.tokens.A }).data);
  assert.equal(seen.includes(nonce), false, 'nobody is told another player\'s number');
});

test('texts are cut to their limit, and the fullest room fits in one property', () => {
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(letter => letter + 'ñ'.repeat(40));
  const game = table(names);
  assert.equal(game.state(names[0]).players[0].name.length, 24);
  const long = 'ñandú '.repeat(200);
  game.act(names[0], 'start');
  game.act(names[0], 'word', { word: long, truth: long });
  names.slice(1).forEach((name, index) => game.act(name, 'write', { text: index + long }));
  game.act(names[0], 'close');
  game.act(names[0], 'openVote');
  const reading = game.state(names[1]).reading;
  assert.equal(reading.length, 8);
  assert.ok(reading.every(entry => entry.text.length <= 280));
  for (const name of names.slice(1)) game.act(name, 'vote', { entry: reading[0].id });
  assert.equal(game.act(names[0], 'reveal').ok, true);
  const stored = Object.entries(game.server.properties()).find(([key]) => key.startsWith('BLEFF_'))[1];
  assert.ok(Buffer.byteLength(stored, 'utf8') < 8000, `the room takes ${Buffer.byteLength(stored, 'utf8')} bytes`);
});

test('old rooms are deleted when a new one is made, and the collection\'s properties are left alone', () => {
  const server = loadBackend({ properties: { SPREADSHEET_ID: 'x', WRITE_KEY: KEY } });
  const made = [];
  for (let index = 0; index < 20; index++) made.push(server.post('bleffCreate', { name: 'A' }, KEY).data.view.code);
  const kept = Object.keys(server.properties());
  assert.ok(kept.filter(key => key.startsWith('BLEFF_')).length <= 12);
  assert.ok(kept.includes('SPREADSHEET_ID') && kept.includes('WRITE_KEY'));
  assert.ok(kept.includes('BLEFF_' + made.at(-1)), 'the newest room is there');
});

test('while another request holds the lock, a change says "busy" and reading the state still answers', () => {
  const busy = loadBackend({ properties: { SPREADSHEET_ID: 'x', WRITE_KEY: KEY }, busy: true });
  assert.deepEqual(codes(busy.post('bleffJoin', { code: 'ABCD', name: 'D' })), ['busy']);
  assert.deepEqual(codes(busy.post('bleffState', { code: 'ABCD', token: 'x' })), ['bleff_no_room']);
});
