// BLEFF, the dictionary game, with one phone each: everyone types a definition, whoever coordinates reads them
// aloud from the screen, everyone votes, and the app says whose each one was and counts the points.
// The rules are the rulebook's (Ruibal). What a phone is told is decided here: before the reveal nobody is told who
// wrote what, and only the coordinator is told which definition is the true one.
//
// A room is one small JSON in the script's properties. It never touches the spreadsheet: a guest, who has no key,
// can play, and nothing a guest sends can reach the collection. Making a room does ask for the key.

const BLEFF_PREFIX = 'BLEFF_';
// So a room always fits in one property (9 kB) and a broken request cannot fill the store.
// inventUpTo: with this many players or fewer the coordinator also hands in an invented definition, the rulebook's
// variant for 3 or 4. It is 0, never: whoever invents knowing the true one has an advantage (Ángela, 20/12).
const BLEFF_LIMITS = { inventUpTo: 0, readmitSeconds: 120, players: 8, name: 24, word: 60, text: 280, rooms: 12, hours: 30, writeSeconds: 90, toStart: 3, cacheSeconds: 21600 };
// No I and no O: they read as 1 and 0 when a code is said aloud.
const BLEFF_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

function bleffRandom(length, alphabet) {
  let text = '';
  for (let index = 0; index < length; index++) text += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  return text;
}

function bleffStore() { return PropertiesService.getScriptProperties(); }

// The room as it was last saved. A phone asks for it every couple of seconds, so that question is answered from
// the cache (quick, and without spending the daily allowance of property reads); a change always starts from the
// property, which is the one that counts.
function bleffLoad(code, fromCache) {
  if (!/^[A-Z]{4}$/.test(code)) return null;
  const cache = fromCache ? CacheService.getScriptCache() : null;
  let raw = cache ? cache.get(BLEFF_PREFIX + code) : null;
  if (!raw) {
    raw = bleffStore().getProperty(BLEFF_PREFIX + code);
    // Back into the cache, so a phone left asking does not spend a property read every time.
    if (raw && cache) cache.put(BLEFF_PREFIX + code, raw, BLEFF_LIMITS.cacheSeconds);
  }
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (error) { return null; }
}

function bleffSave(room) {
  room.v += 1;
  room.updated = Date.now();
  const raw = JSON.stringify(room);
  bleffStore().setProperty(BLEFF_PREFIX + room.code, raw);
  CacheService.getScriptCache().put(BLEFF_PREFIX + room.code, raw, BLEFF_LIMITS.cacheSeconds);
}

function bleffForget(code) {
  bleffStore().deleteProperty(BLEFF_PREFIX + code);
  CacheService.getScriptCache().remove(BLEFF_PREFIX + code);
}

// One change to a room at a time: several people hand in their definition in the same seconds.
function bleffLocked(action, work) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_WAIT_MS)) return refusal(action, 'busy', 'Hay otro pedido en curso. Probá de nuevo.');
  try { return work(); } finally { lock.releaseLock(); }
}

// Old rooms go when a new one is made: the ones nobody touched in a day, and the oldest beyond a handful.
function bleffSweep() {
  const store = bleffStore();
  const rooms = store.getKeys().filter(function (key) { return key.indexOf(BLEFF_PREFIX) === 0; }).map(function (key) {
    let updated = 0;
    try { updated = JSON.parse(store.getProperty(key)).updated || 0; } catch (error) { updated = 0; }
    return { key: key, updated: updated };
  }).sort(function (a, b) { return b.updated - a.updated; });
  const tooOld = Date.now() - BLEFF_LIMITS.hours * 3600 * 1000;
  rooms.forEach(function (room, index) { if (room.updated < tooOld || index >= BLEFF_LIMITS.rooms - 1) bleffForget(room.key.slice(BLEFF_PREFIX.length)); });
}

function bleffText(value, limit) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, limit) : '';
}

// A definition as it is read and voted: it starts with a capital and has no full stop at the end, whoever wrote it.
// At the table one could tell a player by a small first letter or a careful full stop (Ángela, 20/12).
function bleffSentence(value, limit) {
  const text = bleffText(value, limit).replace(/[.\u2026\s]+$/, '');
  for (let index = 0; index < text.length; index++) {
    const letter = text.charAt(index);
    // A definition that starts with a number has no first letter to raise.
    if (letter >= '0' && letter <= '9') return text;
    if (letter.toLowerCase() !== letter.toUpperCase()) return text.slice(0, index) + letter.toUpperCase() + text.slice(index + 1);
  }
  return text;
}

// A new round: nothing written, nobody has voted, and whoever coordinates has to choose the word.
function bleffNewRound(room, coord) {
  room.round += 1;
  room.phase = 'word';
  room.coord = coord;
  // With three or four at the table the coordinator also hands in a definition of their own invention.
  room.variant = room.order.length <= BLEFF_LIMITS.inventUpTo;
  room.word = '';
  room.truth = '';
  room.bluff = '';
  room.deadline = 0;
  room.entries = [];
  room.reading = [];
  room.votes = {};
  // Who votes, in the order they do it, and whom the coordinator passed over.
  room.turns = [];
  room.skipped = [];
  room.result = null;
}

function bleffNext(room, after) {
  const at = room.order.indexOf(after);
  return room.order[(at + 1) % room.order.length];
}

// What the round gave each one, by the rulebook:
//   1 point for each vote your definition receives; 2 for voting the true meaning; 3 for having written the true
//   one (it is set aside, and you do not vote); 3 for the coordinator only when nobody chose the true meaning.
//   Voting your own definition is allowed and gives nothing. With the variant for 3 or 4, the coordinator's invented
//   definition earns its votes too, unless everyone voted it: then the coordinator gets only the 3.
//   With more than one true definition handed in, the round is void and those players still get their 3.
function bleffScore(room) {
  const gained = {};
  room.order.forEach(function (id) { gained[id] = 0; });
  const aside = room.entries.filter(function (entry) { return entry.correct; });
  aside.forEach(function (entry) { gained[entry.by] += 3; });
  if (aside.length > 1) return { gained: gained, isVoid: true };

  const byId = {};
  room.entries.forEach(function (entry) { byId[entry.id] = entry; });
  const voters = Object.keys(room.votes).filter(function (id) { return byId[room.votes[id]]; });
  let onTruth = 0;
  let onBluff = 0;
  voters.forEach(function (voter) {
    const entry = byId[room.votes[voter]];
    if (entry.by === 'truth') { gained[voter] += 2; onTruth += 1; }
    else if (entry.by === 'bluff') onBluff += 1;
    else if (entry.by !== voter) gained[entry.by] += 1;
  });
  if (voters.length > 0 && onTruth === 0) gained[room.coord] += 3;
  if (onBluff > 0 && onBluff < voters.length) gained[room.coord] += onBluff;
  return { gained: gained, isVoid: false };
}

// What one phone is told. Before the reveal: no authors, and the true definition only to the coordinator.
function bleffView(room, me) {
  const isCoord = me === room.coord;
  const view = {
    code: room.code, v: room.v, now: Date.now(), round: room.round, phase: room.phase, me: me, host: room.host, coord: room.coord,
    variant: room.variant, word: room.phase === 'lobby' || room.phase === 'word' ? '' : room.word, deadline: room.deadline,
    players: room.order.map(function (id) { return { id: id, name: room.players[id].name, score: room.players[id].score }; }),
    wrote: room.entries.filter(function (entry) { return entry.by !== 'truth' && entry.by !== 'bluff'; }).map(function (entry) { return entry.by; }),
    voted: Object.keys(room.votes),
  };
  const mine = room.entries.filter(function (entry) { return entry.by === me; })[0];
  view.mine = mine ? mine.text : '';
  if (isCoord && room.phase !== 'reveal') { view.truth = room.truth; view.bluff = room.bluff; }
  // The definitions to read aloud, in an order shuffled once: the coordinator's phone first, everyone's to vote.
  if ((isCoord && room.phase === 'reading') || room.phase === 'voting') {
    const byId = {};
    room.entries.forEach(function (entry) { byId[entry.id] = entry; });
    view.reading = room.reading.map(function (id) { return { id: id, text: byId[id].text }; });
  }
  // Whoever made the room is told whom they are letting back in, and until when.
  if (me === room.host && bleffReadmitted(room)) view.readmit = { player: room.readmit.player, until: room.readmit.until };
  if (room.phase === 'voting') {
    // One at a time and aloud, as at the table: whose turn it is, and every vote already cast, for everyone to see.
    const waiting = bleffVoters(room);
    view.turn = bleffTurn(room);
    view.myVote = room.votes[me] || '';
    view.canVote = view.turn === me;
    view.toVote = waiting.length;
    // Who wrote the true meaning is no secret at the table: they take their 3 points and sit the vote out.
    view.aside = room.entries.filter(function (entry) { return entry.correct; }).map(function (entry) { return entry.by; });
    view.ballots = waiting.filter(function (id) { return room.votes[id]; }).map(function (id) { return { by: id, entry: room.votes[id] }; });
  }
  // The reveal: whose each definition was, who voted it, and what the round gave each one.
  if (room.phase === 'reveal' && room.result) {
    view.result = {
      isVoid: room.result.isVoid,
      truth: room.truth,
      gained: room.result.gained,
      entries: room.entries.map(function (entry) {
        return { id: entry.id, text: entry.text, by: entry.by, aside: entry.correct === true, voters: Object.keys(room.votes).filter(function (id) { return room.votes[id] === entry.id; }) };
      }),
    };
  }
  return view;
}

function bleffRefuse(action, code, message) {
  return jsonResponse(false, null, [createIssue('error', code, message)], { action: action });
}

// Every BLEFF request. Making a room asks for the key; everything else, for the room's code and the player's token.
function bleffRoute(action, body) {
  const payload = body.payload && typeof body.payload === 'object' ? body.payload : {};
  if (action === 'bleffCreate') {
    const denied = keyProblem(body.key);
    if (denied) return jsonResponse(false, null, [denied], { action: action });
  }
  // Reading the state changes nothing and takes no lock: it is what every phone asks every few seconds.
  if (action === 'bleffState') {
    const room = bleffLoad(String(payload.code || ''), true);
    const me = room ? bleffWho(room, payload.token) : null;
    if (!room || !me) return bleffRefuse(action, 'bleff_no_room', 'Esa sala no existe, o no estás en ella.');
    if (payload.v === room.v) return jsonResponse(true, { same: true, v: room.v, now: Date.now() }, [], { action: action });
    return jsonResponse(true, bleffView(room, me), [], { action: action });
  }
  return bleffLocked(action, function () {
    if (action === 'bleffCreate') return bleffCreate(action, payload);
    if (action === 'bleffJoin') return bleffJoin(action, payload, body.key);
    if (action === 'bleffAct') return bleffAct(action, payload);
    return bleffRefuse(action, 'unsupported_action', 'Acción no soportada: ' + action + '.');
  });
}

function bleffWho(room, token) {
  if (typeof token !== 'string' || token === '') return null;
  const found = room.order.filter(function (id) { return room.players[id].token === token; });
  return found.length === 1 ? found[0] : null;
}

// The player whom whoever made the room is letting back in right now, or '' when nobody.
function bleffReadmitted(room) {
  return room.readmit && room.readmit.until > Date.now() && room.players[room.readmit.player] ? room.readmit.player : '';
}

// Those who vote this round, in order: round the table from whoever sits after the coordinator. Not the
// coordinator, nor whoever wrote the true meaning, nor anyone passed over or gone.
function bleffVoters(room) {
  return (room.turns || []).filter(function (id) { return room.players[id] && (room.skipped || []).indexOf(id) === -1; });
}

// Whose turn it is to vote, or '' when everyone has.
function bleffTurn(room) {
  return bleffVoters(room).filter(function (id) { return !room.votes[id]; })[0] || '';
}

function bleffAdd(room, name, nonce) {
  const id = 'p' + (room.seq += 1);
  room.players[id] = { name: name, token: bleffRandom(24, 'abcdefghijklmnopqrstuvwxyz0123456789'), score: 0, nonce: nonce };
  room.order.push(id);
  return id;
}

function bleffCreate(action, payload) {
  const name = bleffText(payload.name, BLEFF_LIMITS.name);
  if (!name) return bleffRefuse(action, 'bleff_name', 'Falta tu nombre.');
  bleffSweep();
  let code = bleffRandom(4, BLEFF_LETTERS);
  for (let tries = 0; tries < 20 && bleffStore().getProperty(BLEFF_PREFIX + code); tries++) code = bleffRandom(4, BLEFF_LETTERS);
  const room = { code: code, v: 0, updated: 0, seq: 0, host: '', order: [], players: {}, round: 0, phase: 'lobby', coord: '', variant: false, word: '', truth: '', bluff: '', deadline: 0, entries: [], reading: [], votes: {}, result: null, readmit: null };
  room.host = bleffAdd(room, name, '');
  bleffSave(room);
  return jsonResponse(true, { token: room.players[room.host].token, view: bleffView(room, room.host) }, [], { action: action });
}

// Joining with a token that is already in the room is coming back: the same player, after a reload.
function bleffJoin(action, payload, key) {
  const room = bleffLoad(bleffText(payload.code, 8).toUpperCase());
  if (!room) return bleffRefuse(action, 'bleff_no_room', 'Esa sala no existe.');
  // A join whose answer was lost is sent again with the same number, made up by the phone: it is the same player
  // coming in, not a second one with a name that is now taken.
  const nonce = typeof payload.nonce === 'string' && /^[a-z0-9]{16,40}$/.test(payload.nonce) ? payload.nonce : '';
  const again = nonce ? room.order.filter(function (id) { return room.players[id].nonce === nonce; })[0] : null;
  const back = bleffWho(room, payload.token) || again;
  if (back) return jsonResponse(true, { token: room.players[back].token, view: bleffView(room, back) }, [], { action: action });
  const name = bleffText(payload.name, BLEFF_LIMITS.name);
  if (!name) return bleffRefuse(action, 'bleff_name', 'Falta tu nombre.');
  // Someone who lost their place (another browser, another phone) takes it again, with its points, when whoever
  // made the room has just let them: they come in with the name they had, and the old phone is out.
  // Whoever made the room can lose their phone too, and nobody else could let them back in: with the key of the
  // collection and the name they had, they take their place again by themselves. A wrong key is no key.
  const isMaker = typeof key === 'string' && key !== '' && keyProblem(key) === null && room.players[room.host].name.toLowerCase() === name.toLowerCase();
  const seat = isMaker ? room.host : bleffReadmitted(room);
  if (seat && room.players[seat].name.toLowerCase() === name.toLowerCase()) {
    room.players[seat].token = bleffRandom(24, 'abcdefghijklmnopqrstuvwxyz0123456789');
    room.players[seat].nonce = nonce;
    if (!isMaker) room.readmit = null;
    bleffSave(room);
    return jsonResponse(true, { token: room.players[seat].token, view: bleffView(room, seat) }, [], { action: action });
  }
  // Once the game starts the room is closed: who plays, and in what order, is settled.
  if (room.phase !== 'lobby') return bleffRefuse(action, 'bleff_started', 'La partida ya empezó. Si ya estabas jugando, pedile a quien creó la sala que te deje volver a entrar.');
  if (room.order.length >= BLEFF_LIMITS.players) return bleffRefuse(action, 'bleff_full', 'La sala está llena.');
  if (room.order.some(function (id) { return room.players[id].name.toLowerCase() === name.toLowerCase(); })) return bleffRefuse(action, 'bleff_name_taken', 'Ya hay alguien con ese nombre en la sala.');
  const id = bleffAdd(room, name, nonce);
  bleffSave(room);
  return jsonResponse(true, { token: room.players[id].token, view: bleffView(room, id) }, [], { action: action });
}

// Everything a player does inside a room. A request that arrives twice, or after its moment passed, changes
// nothing and answers the room as it is: a phone that did not hear the answer can simply send it again.
function bleffAct(action, payload) {
  const room = bleffLoad(String(payload.code || ''));
  const me = room ? bleffWho(room, payload.token) : null;
  if (!room || !me) return bleffRefuse(action, 'bleff_no_room', 'Esa sala no existe, o no estás en ella.');
  const act = String(payload.act || '');
  const isCoord = me === room.coord;
  const isHost = me === room.host;
  const sameRound = payload.round === room.round;
  const done = function () { return jsonResponse(true, bleffView(room, me), [], { action: action }); };
  const save = function () { bleffSave(room); return done(); };

  if (act === 'start') {
    if (!isHost || room.phase !== 'lobby') return done();
    if (room.order.length < BLEFF_LIMITS.toStart) return bleffRefuse(action, 'bleff_few', 'Hacen falta ' + BLEFF_LIMITS.toStart + ' para jugar.');
    // The first of the list coordinates the first round; then the next one down, and round again.
    bleffNewRound(room, room.order[0]);
    return save();
  }
  if (act === 'order') {
    // Whoever made the room puts the players in order, before starting: the order they sit in. The whole order
    // is sent, so a request that arrives twice leaves it the same.
    const wanted = Array.isArray(payload.order) ? payload.order : [];
    const same = wanted.length === room.order.length && room.order.every(function (id) { return wanted.indexOf(id) !== -1; });
    if (!isHost || room.phase !== 'lobby' || !same) return done();
    room.order = wanted.slice();
    return save();
  }
  if (act === 'readmit') {
    // Whoever made the room lets one player come back in, for a couple of minutes, or stops letting them.
    const target = String(payload.player || '');
    if (!isHost || target === me || !room.players[target]) return done();
    room.readmit = payload.open === false ? null : { player: target, until: Date.now() + BLEFF_LIMITS.readmitSeconds * 1000 };
    return save();
  }
  if (act === 'drop') {
    // Whoever made the room takes someone out; anyone takes themselves out.
    const target = String(payload.player || '');
    if ((!isHost && target !== me) || !room.players[target]) return done();
    const wasCoord = target === room.coord;
    const follows = room.order.length > 1 ? bleffNext(room, target) : '';
    room.order = room.order.filter(function (id) { return id !== target; });
    if (room.readmit && room.readmit.player === target) room.readmit = null;
    delete room.players[target];
    delete room.votes[target];
    room.entries = room.entries.filter(function (entry) { return entry.by !== target; });
    room.reading = room.reading.filter(function (id) { return room.entries.some(function (entry) { return entry.id === id; }); });
    if (room.order.length === 0) { bleffForget(room.code); return jsonResponse(true, { gone: true }, [], { action: action }); }
    if (target === room.host) room.host = room.order[0];
    // Without its coordinator the round cannot go on: a new one starts with whoever was next.
    if (wasCoord && room.phase !== 'lobby') bleffNewRound(room, follows);
    return save();
  }
  if (act === 'finish') {
    // The game is over: back to the lobby, with the points at zero, for another one with whoever is here.
    if (!isHost || room.phase === 'lobby') return done();
    room.order.forEach(function (id) { room.players[id].score = 0; });
    bleffNewRound(room, room.order[0]);
    room.round = 0;
    room.phase = 'lobby';
    return save();
  }
  if (!sameRound) return done();

  if (act === 'word') {
    if (!isCoord || room.phase !== 'word') return done();
    const word = bleffText(payload.word, BLEFF_LIMITS.word);
    const truth = bleffSentence(payload.truth, BLEFF_LIMITS.text);
    const bluff = bleffSentence(payload.bluff, BLEFF_LIMITS.text);
    // The word goes first, said aloud, so everyone starts writing; its true definition is copied from the card
    // meanwhile (the «truth» act). Sending both at once still works.
    if (!word) return bleffRefuse(action, 'bleff_word', 'Falta la palabra.');
    if (room.variant && !bluff) return bleffRefuse(action, 'bleff_bluff', 'Con tres o cuatro jugadores, quien coordina también inventa una definición.');
    room.word = word;
    room.truth = truth;
    room.bluff = room.variant ? bluff : '';
    room.phase = 'writing';
    room.deadline = Date.now() + BLEFF_LIMITS.writeSeconds * 1000;
    return save();
  }
  if (act === 'write') {
    if (isCoord || room.phase !== 'writing') return done();
    const text = bleffSentence(payload.text, BLEFF_LIMITS.text);
    room.entries = room.entries.filter(function (entry) { return entry.by !== me; });
    if (text) room.entries.push({ id: bleffRandom(6, 'abcdefghijklmnopqrstuvwxyz'), by: me, text: text });
    return save();
  }
  if (act === 'truth') {
    // The true definition, copied from the card while the others write. It can be corrected until writing closes.
    if (!isCoord || room.phase !== 'writing') return done();
    const copied = bleffSentence(payload.truth, BLEFF_LIMITS.text);
    if (!copied) return bleffRefuse(action, 'bleff_truth', 'Falta la definición verdadera: copiala de la tarjeta.');
    room.truth = copied;
    return save();
  }
  if (act === 'close') {
    if (!isCoord || room.phase !== 'writing') return done();
    if (!room.truth) return bleffRefuse(action, 'bleff_truth', 'Falta la definición verdadera: copiala de la tarjeta.');
    // Everything handed in and the card's definition, in an order shuffled once: the coordinator looks them over
    // in silence, as with the paper slips, sets aside a true one if there is any, and reads the rest aloud.
    room.entries.push({ id: bleffRandom(6, 'abcdefghijklmnopqrstuvwxyz'), by: 'truth', text: room.truth });
    if (room.variant) room.entries.push({ id: bleffRandom(6, 'abcdefghijklmnopqrstuvwxyz'), by: 'bluff', text: room.bluff });
    const ids = room.entries.map(function (entry) { return entry.id; });
    for (let index = ids.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      const kept = ids[index]; ids[index] = ids[other]; ids[other] = kept;
    }
    room.reading = ids;
    room.phase = 'reading';
    return save();
  }
  if (act === 'openVote') {
    if (!isCoord || room.phase !== 'reading') return done();
    // With the vote, the coordinator says which of the definitions handed in are the true one, if any. Such a
    // definition was not read: it is set aside, its writer earns 3 points and does not vote. More than one voids
    // the round. The card's own definition is never one of them.
    const correct = Array.isArray(payload.correct) ? payload.correct : [];
    room.entries.forEach(function (entry) { entry.correct = entry.by !== 'truth' && entry.by !== 'bluff' && correct.indexOf(entry.id) !== -1; });
    if (room.entries.filter(function (entry) { return entry.correct; }).length > 1) return bleffReveal(room, save);
    room.reading = room.reading.filter(function (id) { return room.entries.some(function (entry) { return entry.id === id && !entry.correct; }); });
    const aside = room.entries.filter(function (entry) { return entry.correct; }).map(function (entry) { return entry.by; });
    const from = room.order.indexOf(room.coord);
    room.turns = [];
    for (let step = 1; step < room.order.length; step++) {
      const id = room.order[(from + step) % room.order.length];
      if (aside.indexOf(id) === -1) room.turns.push(id);
    }
    room.skipped = [];
    room.phase = 'voting';
    return save();
  }
  if (act === 'vote') {
    // Only whoever's turn it is, and once: a vote said aloud is said.
    if (room.phase !== 'voting' || bleffTurn(room) !== me) return done();
    if (room.reading.indexOf(payload.entry) === -1) return bleffRefuse(action, 'bleff_vote', 'Esa definición no está entre las que se leyeron.');
    room.votes[me] = payload.entry;
    return save();
  }
  if (act === 'skip') {
    // The coordinator, or whoever made the room, passes over the one whose turn it is: a phone that died.
    if ((!isCoord && !isHost) || room.phase !== 'voting' || payload.player !== bleffTurn(room)) return done();
    room.skipped.push(payload.player);
    return save();
  }
  if (act === 'reveal') {
    if (!isCoord || room.phase !== 'voting') return done();
    return bleffReveal(room, save);
  }
  if (act === 'next') {
    if ((!isCoord && !isHost) || room.phase !== 'reveal') return done();
    bleffNewRound(room, bleffNext(room, room.coord));
    return save();
  }
  return bleffRefuse(action, 'unsupported_action', 'BLEFF no sabe hacer eso: ' + act + '.');
}

// The round is over: the points are counted and added, and everyone is told whose each definition was.
function bleffReveal(room, save) {
  const score = bleffScore(room);
  Object.keys(score.gained).forEach(function (id) { if (room.players[id]) room.players[id].score += score.gained[id]; });
  room.result = { isVoid: score.isVoid, gained: score.gained };
  room.phase = 'reveal';
  return save();
}
