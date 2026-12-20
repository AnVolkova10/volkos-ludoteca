// Plays BLEFF against a backend as a whole table of phones would, and says how long each kind of request took.
// It never prints the address, the key or the room's code, and leaves no room behind.
//
//   node scripts/bleff-table.mjs [local|test|live] [players] [rounds]
//   node scripts/bleff-table.mjs live 5 --minutes=35     a game as long as a real one, at a table's pace
//
// local is the backend on this computer (npm run backend:local); test, the temporary web app of a release; live, the
// published one. Everyone hands in and votes in the same instant, which is the hard case for the backend.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envOf = file => (existsSync(join(ROOT, file)) ? parseEnv(readFileSync(join(ROOT, file), 'utf8')) : {});
const [target = 'local', playersArg = '5', roundsArg = '2'] = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
// With --minutes the game lasts that long: people take their time between steps, and every phone keeps asking for
// the room every couple of seconds, as the app does. It says how many of those questions failed or were slow.
const MINUTES = Number((process.argv.find(arg => arg.startsWith('--minutes=')) ?? '=0').split('=')[1]);
const POLL_MS = 1800;
const SLOW_MS = 5000;
const pause = seconds => (MINUTES > 0 ? new Promise(done => setTimeout(done, seconds * 1000)) : Promise.resolve());
const polls = { count: 0, failed: 0, slow: 0, slowest: 0, total: 0 };
let over = false;

// One phone asking for the room again and again, as the app does while its page is looked at.
async function keepAsking(code, token) {
  let v;
  while (!over) {
    const started = Date.now();
    let answer;
    try {
      const response = await fetch(url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'bleffState', payload: { code, token, ...(v === undefined ? {} : { v }) } }) });
      answer = JSON.parse(await response.text());
    } catch { answer = null; }
    const took = Date.now() - started;
    if (over) break;
    polls.count += 1;
    polls.total += took;
    polls.slowest = Math.max(polls.slowest, took);
    if (!answer || !answer.ok) polls.failed += 1; else v = answer.data.v;
    if (took > SLOW_MS) polls.slow += 1;
    await new Promise(done => setTimeout(done, POLL_MS));
  }
}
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
  must(PLAYERS >= 3 && PLAYERS <= 8 && (ROUNDS >= 1 || MINUTES > 0), 'Three to eight players, at least one round.');
  const endAt = Date.now() + MINUTES * 60_000;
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
  let played = 0;
  const expected = NAMES.map(() => 0);
  const asking = MINUTES > 0 ? tokens.map(token => keepAsking(code, token)) : [];
  try {
    must((await state(0)).players.length === PLAYERS, 'Not everyone is in the room.');
    must((await act(0, 'start')).phase === 'word', 'The game did not start.');
    for (let turn = 0; MINUTES > 0 ? Date.now() < endAt : turn < ROUNDS; turn++) {
      const table = await state(0);
      round = table.round;
      const coord = NAMES.indexOf(table.players.find(player => player.id === table.coord).name);
      const others = NAMES.map((_, seat) => seat).filter(seat => seat !== coord);
      await pause(20);
      await act(coord, 'word', { word: 'ZANGOLOTINO' });
      await pause(45);
      // Everyone hands in their definition in the same instant, while everyone's phone keeps asking for the state.
      const [, , seen] = await Promise.all([
        Promise.all(others.map(seat => act(seat, 'write', { text: `Definición de ${NAMES[seat]}, ronda ${round}` }))),
        // The coordinator copies the card's definition in that same instant.
        act(coord, 'truth', { truth: `La verdadera, ronda ${round}` }),
        Promise.all(NAMES.map((_, seat) => state(seat))),
      ]);
      must(seen.every(view => view.phase === 'writing'), 'A phone saw another phase while writing.');
      const closed = await act(coord, 'close');
      must(closed.review.length === others.length, `Only ${closed.review.length} of ${others.length} definitions landed.`);
      await pause(15);
      const reading = (await act(coord, 'read', { correct: [] })).reading;
      await pause(40);
      await act(coord, 'openVote');
      await pause(20);
      const truth = reading.find(entry => entry.text.startsWith('La verdadera')).id;
      // Everyone votes in the same instant: the first for the next one's definition, the rest for the true one.
      const fooled = others[0];
      const liar = others[1];
      const lie = reading.find(entry => entry.text === `Definición de ${NAMES[liar]}, ronda ${round}`).id;
      // One at a time, in the order the backend says; everyone else tries out of turn in that same instant, in vain.
      for (let tries = 0; tries <= others.length; tries++) {
        const now = await state(coord);
        must(now.voted.length <= others.length, 'More votes than voters.');
        if (!now.turn) break;
        must(tries < others.length, 'The turn never came round to everyone.');
        // Whoever's turn it is votes; several turns can pass in one go, as each vote hands the turn on.
        await Promise.all(others.map(other => act(other, 'vote', { entry: other === fooled ? lie : truth })));
      }
      const revealed = await act(coord, 'reveal');
      must(revealed.voted.length === others.length, `Only ${revealed.voted.length} of ${others.length} votes landed.`);
      others.forEach(seat => { if (seat !== fooled) expected[seat] += 2; });
      expected[liar] += 1;
      // By name: those who join in the same instant do not sit in the order they were sent.
      const scores = NAMES.map(name => revealed.players.find(player => player.name === name).score);
      must(scores.join() === expected.join(), `The points are ${scores.join()} and should be ${expected.join()}.`);
      // A phone that already has the latest state is told only that.
      must((await state(fooled, revealed.v)).same === true, 'An unchanged state was sent whole.');
      await pause(20);
      await act(coord, 'next');
      played += 1;
    }
  } finally {
    over = true;
    await Promise.all(asking);
    // Everyone leaves, the maker last: the empty room is deleted.
    for (let seat = PLAYERS - 1; seat >= 0; seat--) {
      const me = (await state(seat)).me;
      await ask('leave', 'bleffAct', { code, token: tokens[seat], act: 'drop', player: me });
    }
    const after = await ask('state', 'bleffState', { code, token: tokens[0] });
    must(!after.ok, 'The room is still there.');
  }
  return played;
}

const middle = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
play().then(played => {
  if (MINUTES > 0) console.log(`${MINUTES} minutes at a table's pace: ${polls.count} questions about the room from ${PLAYERS} phones · ${polls.failed} failed · ${polls.slow} took over ${SLOW_MS / 1000} s · usual ${Math.round(polls.total / Math.max(1, polls.count))} ms · slowest ${polls.slowest} ms`);
  console.log(`${PLAYERS} players, ${played} rounds on ${target}: every definition and every vote landed, the points are right, the room is gone.`);
  for (const [kind, list] of Object.entries(times)) console.log(`  ${kind.padEnd(9)} ${String(list.length).padStart(3)} requests · usual ${middle(list)} ms · slowest ${Math.max(...list)} ms`);
  console.log(`  sent again because the backend was busy or silent: ${again}`);
}, error => { console.error(`BLEFF failed on ${target}: ${error.message}`); process.exitCode = 1; });
