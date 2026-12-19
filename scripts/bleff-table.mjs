// Plays BLEFF against a backend as a whole table of phones would, and says how long each kind of request took.
// It never prints the address, the key or the room's code, and leaves no room behind.
//
//   node scripts/bleff-table.mjs [local|test|live] [players] [rounds]
//
// local is the backend on this computer (npm run backend:local); test, the temporary web app of a release; live, the
// published one. Everyone hands in and votes in the same instant, which is the hard case for the backend.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envOf = file => (existsSync(join(ROOT, file)) ? parseEnv(readFileSync(join(ROOT, file), 'utf8')) : {});
const [target = 'local', playersArg = '5', roundsArg = '2'] = process.argv.slice(2);
const PLAYERS = Number(playersArg);
const ROUNDS = Number(roundsArg);
const NAMES = ['Ángela', 'Lu', 'Aldi', 'Mati', 'Sofi', 'Nico', 'Juli', 'Caro'].slice(0, PLAYERS);

function addressOf() {
  if (target === 'local') return 'http://127.0.0.1:8787/exec';
  if (target === 'live') return envOf('.env').VITE_APPS_SCRIPT_URL ?? '';
  const file = join(ROOT, 'apps-script', '.test-deployment');
  return target === 'test' && existsSync(file) ? `https://script.google.com/macros/s/${readFileSync(file, 'utf8').trim()}/exec` : '';
}

const url = addressOf();
const key = target === 'local' ? 'local' : (envOf('.env.release').BACKEND_WRITE_KEY ?? '').trim();
const times = {};
let again = 0;

// One request, sent again when the backend is busy or does not answer JSON: what the app does too.
async function ask(kind, action, payload, withKey) {
  for (let attempt = 0; ; attempt++) {
    const started = Date.now();
    let answer;
    try {
      const response = await fetch(url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, payload, ...(withKey ? { key } : {}) }) });
      answer = JSON.parse(await response.text());
    } catch { answer = null; }
    (times[kind] ??= []).push(Date.now() - started);
    const busy = answer && !answer.ok && answer.errors.some(issue => issue.code === 'busy');
    if (answer && !busy) return answer;
    if (attempt === 3) throw new Error(`${kind}: no answer after four tries`);
    again += 1;
  }
}

const must = (condition, message) => { if (!condition) throw new Error(message); };

async function play() {
  must(url !== '', 'There is no address for that target.');
  must(PLAYERS >= 3 && PLAYERS <= 8 && ROUNDS >= 1, 'Three to eight players, at least one round.');
  const made = await ask('create', 'bleffCreate', { name: NAMES[0] }, true);
  must(made.ok, `The room was not made: ${made.errors.map(issue => issue.code).join(', ')}`);
  const code = made.data.view.code;
  const tokens = [made.data.token];
  // Everyone joins at once.
  const joined = await Promise.all(NAMES.slice(1).map(name => ask('join', 'bleffJoin', { code, name })));
  must(joined.every(answer => answer.ok), 'Someone could not join.');
  tokens.push(...joined.map(answer => answer.data.token));
  const state = async (seat, v) => (await ask('state', 'bleffState', { code, token: tokens[seat], ...(v === undefined ? {} : { v }) })).data;
  const act = async (seat, what, more = {}) => {
    const answer = await ask(what, 'bleffAct', { code, token: tokens[seat], act: what, round, ...more });
    must(answer.ok, `${what} was refused: ${answer.errors.map(issue => issue.code).join(', ')}`);
    return answer.data;
  };
  let round = 0;
  const expected = NAMES.map(() => 0);
  try {
    must((await state(0)).players.length === PLAYERS, 'Not everyone is in the room.');
    must((await act(0, 'start')).phase === 'word', 'The game did not start.');
    for (let turn = 0; turn < ROUNDS; turn++) {
      const table = await state(0);
      round = table.round;
      const coord = NAMES.indexOf(table.players.find(player => player.id === table.coord).name);
      const others = NAMES.map((_, seat) => seat).filter(seat => seat !== coord);
      await act(coord, 'word', { word: 'ZANGOLOTINO', truth: `La verdadera, ronda ${round}`, bluff: 'La que inventa quien coordina' });
      // Everyone hands in their definition in the same instant, while everyone's phone keeps asking for the state.
      const [, seen] = await Promise.all([
        Promise.all(others.map(seat => act(seat, 'write', { text: `Definición de ${NAMES[seat]}, ronda ${round}` }))),
        Promise.all(NAMES.map((_, seat) => state(seat))),
      ]);
      must(seen.every(view => view.phase === 'writing'), 'A phone saw another phase while writing.');
      const closed = await act(coord, 'close');
      must(closed.review.length === others.length, `Only ${closed.review.length} of ${others.length} definitions landed.`);
      const reading = (await act(coord, 'read', { correct: [] })).reading;
      await act(coord, 'openVote');
      const truth = reading.find(entry => entry.text.startsWith('La verdadera')).id;
      // Everyone votes in the same instant: the first for the next one's definition, the rest for the true one.
      const fooled = others[0];
      const liar = others[1];
      const lie = reading.find(entry => entry.text === `Definición de ${NAMES[liar]}, ronda ${round}`).id;
      await Promise.all(others.map(seat => act(seat, 'vote', { entry: seat === fooled ? lie : truth })));
      const revealed = await act(coord, 'reveal');
      must(revealed.voted.length === others.length, `Only ${revealed.voted.length} of ${others.length} votes landed.`);
      others.forEach(seat => { if (seat !== fooled) expected[seat] += 2; });
      expected[liar] += 1;
      // By name: those who join in the same instant do not sit in the order they were sent.
      const scores = NAMES.map(name => revealed.players.find(player => player.name === name).score);
      must(scores.join() === expected.join(), `The points are ${scores.join()} and should be ${expected.join()}.`);
      // A phone that already has the latest state is told only that.
      must((await state(fooled, revealed.v)).same === true, 'An unchanged state was sent whole.');
      await act(coord, 'next');
    }
  } finally {
    // Everyone leaves, the maker last: the empty room is deleted.
    for (let seat = PLAYERS - 1; seat >= 0; seat--) {
      const me = (await state(seat)).me;
      await ask('leave', 'bleffAct', { code, token: tokens[seat], act: 'drop', player: me });
    }
    const after = await ask('state', 'bleffState', { code, token: tokens[0] });
    must(!after.ok, 'The room is still there.');
  }
}

const middle = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
play().then(() => {
  console.log(`${PLAYERS} players, ${ROUNDS} rounds on ${target}: every definition and every vote landed, the points are right, the room is gone.`);
  for (const [kind, list] of Object.entries(times)) console.log(`  ${kind.padEnd(9)} ${String(list.length).padStart(3)} requests · usual ${middle(list)} ms · slowest ${Math.max(...list)} ms`);
  console.log(`  sent again because the backend was busy or silent: ${again}`);
}, error => { console.error(`BLEFF failed on ${target}: ${error.message}`); process.exitCode = 1; });
