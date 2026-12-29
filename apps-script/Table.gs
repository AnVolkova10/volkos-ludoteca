// The table of MUNCHKIN's counter: everyone keeps their level and their gear on their own phone, and here is where
// each phone learns the others' numbers. There is one table and no code to type: whoever opens the counter and gives
// a name sits down at it (Ángela, 29/12: the app is used by her own group, and a room's code was one step too many).
//
// It holds numbers and names, nothing else, in one small JSON in the script's properties. It never touches the
// spreadsheet and asks for no key: nothing sent here can reach the collection. A table nobody touches empties itself.

const TABLE_PROPERTY = 'TABLE_MUNCHKIN';
const TABLE_LIMITS = { players: 6, name: 24, idleHours: 6, cacheSeconds: 21600 };
// The rules a number has to keep. They are the counter's own, in src/domain/levels.ts: a test holds the two together.
const TABLE_RULES = { startLevel: 1, winLevel: 10, gearLimit: 99 };

function tableEmpty() {
  return { v: 0, updated: 0, seq: 0, game: 1, order: [], players: {} };
}

// The table as it was last saved, or an empty one. A phone asks for it every few seconds, so that question is
// answered from the cache; a change always starts from the property, which is the one that counts.
function tableLoad(fromCache) {
  const cache = fromCache ? CacheService.getScriptCache() : null;
  let raw = cache ? cache.get(TABLE_PROPERTY) : null;
  if (!raw) {
    raw = PropertiesService.getScriptProperties().getProperty(TABLE_PROPERTY);
    if (raw && cache) cache.put(TABLE_PROPERTY, raw, TABLE_LIMITS.cacheSeconds);
  }
  let table = null;
  try { table = raw ? JSON.parse(raw) : null; } catch (error) { table = null; }
  if (!table || !table.players || !Array.isArray(table.order)) return tableEmpty();
  // Left alone for hours, the game is over and those who played it are gone: whoever comes next finds it empty.
  // Its count goes on, so a phone that still shows the old table is told it changed.
  if (Date.now() - table.updated > TABLE_LIMITS.idleHours * 3600 * 1000) {
    const fresh = tableEmpty();
    fresh.v = table.v + 1;
    fresh.game = table.game + 1;
    return fresh;
  }
  return table;
}

function tableSave(table) {
  table.v += 1;
  table.updated = Date.now();
  const raw = JSON.stringify(table);
  PropertiesService.getScriptProperties().setProperty(TABLE_PROPERTY, raw);
  CacheService.getScriptCache().put(TABLE_PROPERTY, raw, TABLE_LIMITS.cacheSeconds);
}

function tableLocked(action, work) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_WAIT_MS)) return refusal(action, 'busy', 'Hay otro pedido en curso. Probá de nuevo.');
  try { return work(); } finally { lock.releaseLock(); }
}

function tableText(value, limit) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, limit) : '';
}

function tableRandom(length) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let text = '';
  for (let index = 0; index < length; index++) text += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  return text;
}

function tableWhole(value, from, to) {
  return typeof value === 'number' && isFinite(value) && Math.floor(value) === value && value >= from && value <= to;
}

// The three numbers a phone sends about its player, or null when any of them is not one the counter could show.
function tableNumbers(payload) {
  if (!tableWhole(payload.level, TABLE_RULES.startLevel, TABLE_RULES.winLevel)) return null;
  if (!tableWhole(payload.gear, 0, TABLE_RULES.gearLimit)) return null;
  if (payload.gender !== 'female' && payload.gender !== 'male') return null;
  return { level: payload.level, gear: payload.gear, gender: payload.gender };
}

function tableWho(table, token) {
  if (typeof token !== 'string' || token === '') return '';
  const found = table.order.filter(function (id) { return table.players[id].token === token; });
  return found.length === 1 ? found[0] : '';
}

// What a phone is told: who sits at the table and with what, and which of them it is ('' when none). Whoever has not
// sat down is told only how many are playing: the page is public, and the names of those at the table are for the
// table. It is enough to learn that a game is going on.
function tableView(table, me) {
  return {
    v: table.v, now: Date.now(), game: table.game, me: me, count: table.order.length,
    players: me === '' ? [] : table.order.map(function (id) {
      const player = table.players[id];
      return { id: id, name: player.name, level: player.level, gear: player.gear, gender: player.gender };
    }),
  };
}

function tableRefuse(action, code, message) {
  return jsonResponse(false, null, [createIssue('error', code, message)], { action: action });
}

function tableRoute(action, body) {
  const payload = body.payload && typeof body.payload === 'object' ? body.payload : {};
  // Reading changes nothing and takes no lock: it is what every phone asks every few seconds.
  if (action === 'tableState') {
    const table = tableLoad(true);
    const me = tableWho(table, payload.token);
    // The same table, and the phone still is who it was (or still is nobody): nothing to send.
    if (payload.v === table.v && (payload.me || '') === me) return jsonResponse(true, { same: true, v: table.v, now: Date.now() }, [], { action: action });
    return jsonResponse(true, tableView(table, me), [], { action: action });
  }
  return tableLocked(action, function () {
    if (action === 'tableJoin') return tableJoin(action, payload);
    if (action === 'tableSet') return tableSet(action, payload);
    if (action === 'tableAct') return tableAct(action, payload);
    return tableRefuse(action, 'unsupported_action', 'Acción no soportada: ' + action + '.');
  });
}

// Sitting down. A phone that already has a seat keeps it: its token says so, or the number it made up for this join
// when the answer to the first try was lost.
function tableJoin(action, payload) {
  const table = tableLoad(false);
  const nonce = typeof payload.nonce === 'string' && /^[a-z0-9]{16,40}$/.test(payload.nonce) ? payload.nonce : '';
  const again = nonce ? table.order.filter(function (id) { return table.players[id].nonce === nonce; })[0] : '';
  const back = tableWho(table, payload.token) || again;
  if (back) return jsonResponse(true, { token: table.players[back].token, view: tableView(table, back) }, [], { action: action });
  const name = tableText(payload.name, TABLE_LIMITS.name);
  if (!name) return tableRefuse(action, 'table_name', 'Falta tu nombre.');
  // A name that is already at the table is that same person coming back from another phone or another browser:
  // they take their seat again, with the numbers it had, and the phone that held it is nobody. Among friends a name
  // is enough; without this, a phone that ran out of battery would keep its player's seat until the table emptied.
  const seat = table.order.filter(function (id) { return table.players[id].name.toLowerCase() === name.toLowerCase(); })[0];
  if (seat) {
    table.players[seat].token = tableRandom(24);
    table.players[seat].nonce = nonce;
    // The count of the phone that held the seat means nothing to this one, whose clock may run behind.
    table.players[seat].stamp = 0;
    tableSave(table);
    return jsonResponse(true, { token: table.players[seat].token, view: tableView(table, seat), back: true }, [], { action: action });
  }
  if (table.order.length >= TABLE_LIMITS.players) return tableRefuse(action, 'table_full', 'La mesa está llena.');
  // Whoever sits down brings what their phone was already counting; numbers that make no sense start from the start.
  const numbers = tableNumbers(payload) || { level: TABLE_RULES.startLevel, gear: 0, gender: 'female' };
  const id = 'p' + (table.seq += 1);
  table.players[id] = { name: name, token: tableRandom(24), nonce: nonce, level: numbers.level, gear: numbers.gear, gender: numbers.gender, stamp: 0 };
  table.order.push(id);
  tableSave(table);
  return jsonResponse(true, { token: table.players[id].token, view: tableView(table, id) }, [], { action: action });
}

// A phone's own numbers, as they are now. They arrive whole, not as «one more», so one that arrives twice changes
// nothing; and each carries a count from the phone, so one that arrives late cannot undo a newer one.
function tableSet(action, payload) {
  const table = tableLoad(false);
  const me = tableWho(table, payload.token);
  if (!me) return jsonResponse(true, tableView(table, ''), [], { action: action });
  const player = table.players[me];
  const numbers = tableNumbers(payload);
  const stamp = tableWhole(payload.stamp, 1, 9007199254740991) ? payload.stamp : 0;
  // Sent for a game that is over (someone started a new one meanwhile): it is not taken, and the phone is told.
  if (!numbers || stamp <= player.stamp || payload.game !== table.game) return jsonResponse(true, tableView(table, me), [], { action: action });
  player.stamp = stamp;
  if (player.level === numbers.level && player.gear === numbers.gear && player.gender === numbers.gender) return jsonResponse(true, tableView(table, me), [], { action: action });
  player.level = numbers.level;
  player.gear = numbers.gear;
  player.gender = numbers.gender;
  tableSave(table);
  return jsonResponse(true, tableView(table, me), [], { action: action });
}

// What else someone seated can do: leave, take out someone who is no longer there, and start a new game for all.
// It is a table of friends: anyone seated may do any of the three.
function tableAct(action, payload) {
  const table = tableLoad(false);
  const me = tableWho(table, payload.token);
  if (!me) return jsonResponse(true, tableView(table, ''), [], { action: action });
  const act = String(payload.act || '');
  if (act === 'leave' || act === 'drop') {
    const target = act === 'leave' ? me : String(payload.player || '');
    if (!table.players[target]) return jsonResponse(true, tableView(table, me), [], { action: action });
    table.order = table.order.filter(function (id) { return id !== target; });
    delete table.players[target];
    tableSave(table);
    return jsonResponse(true, tableView(table, target === me ? '' : me), [], { action: action });
  }
  if (act === 'restart') {
    // Sent for a game that is already over: someone else started the new one first, and this is not a second.
    if (payload.game !== table.game) return jsonResponse(true, tableView(table, me), [], { action: action });
    table.game += 1;
    table.order.forEach(function (id) {
      table.players[id].level = TABLE_RULES.startLevel;
      table.players[id].gear = 0;
    });
    tableSave(table);
    return jsonResponse(true, tableView(table, me), [], { action: action });
  }
  return tableRefuse(action, 'unsupported_action', 'La mesa no sabe hacer eso: ' + act + '.');
}
