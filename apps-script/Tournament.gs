// The tournament: people, editions and plays, each in a tab of its own. Anyone reads them; saving asks for the key,
// like the collection. A play is the unit: the table of an edition is never kept, the app works it out from the
// plays. Nothing here touches the tabs of the collection, and without these three tabs the collection reads the same.
//
// A row is saved whole: the request says everything the row holds, and it is all or nothing. A row is never removed:
// a person who left, an edition or a play loaded by mistake stays with `active` off, and keeps its id.

// --- Reading ---

// A number kept inside a cell of several things: '' is null («not noted», never 0); what is not a number is undefined.
function partNumber(text) {
  if (text === '') return null;
  if (!/^-?\d+(\.\d+)?$/.test(text)) return undefined;
  return Number(text);
}

// «P1:red | P2:green» as [{ person, color }], or null when a part cannot be read.
function seatsFromCell(value) {
  const seats = [];
  const parts = cellToList(value);
  for (let index = 0; index < parts.length; index++) {
    const part = parts[index].split(':');
    if (part.length !== 2 || !/^P[1-9]\d*$/.test(part[0])) return null;
    seats.push({ person: part[0], color: part[1] });
  }
  return seats;
}

// «60:strategy | 12:» as [{ gameId, discipline }], or null.
function slotsFromCell(value) {
  const slots = [];
  const parts = cellToList(value);
  for (let index = 0; index < parts.length; index++) {
    const part = parts[index].split(':');
    if (part.length !== 2 || !/^[1-9]\d*$/.test(part[0])) return null;
    slots.push({ gameId: Number(part[0]), discipline: part[1] });
  }
  return slots;
}

// «P1:240:1:4 | P4::2:3» as [{ person, score, place, points }], or null.
function resultsFromCell(value) {
  const results = [];
  const parts = cellToList(value);
  for (let index = 0; index < parts.length; index++) {
    const part = parts[index].split(':');
    if (part.length !== 4 || !/^P[1-9]\d*$/.test(part[0])) return null;
    const score = partNumber(part[1]);
    const place = partNumber(part[2]);
    const points = partNumber(part[3]);
    if (score === undefined || points === undefined || !isWholeNumber(place) || place < 1) return null;
    results.push({ person: part[0], score: score, place: place, points: points });
  }
  return results.length > 0 ? results : null;
}

// A day, as text: a cell someone turned into a date by hand still reads as 2026-12-20.
function cellToDay(value) {
  return cellToText(value).slice(0, 10);
}

// An edition's id is T1, T2…: the number of the tournament. The first backend called them E1, E2…: a row kept
// that way reads as T1, and is found as T1.
function tidyId(text) {
  return /^E[1-9]\d*$/.test(text) ? 'T' + text.slice(1) : text;
}

function personFromRow(row) {
  const id = cellToText(row.id);
  if (!/^P[1-9]\d*$/.test(id)) return null;
  return { id: id, name: cellToText(row.name), color: cellToText(row.color), color2: cellToText(row.color2), active: cellToFlag(row.active) };
}

function eventFromRow(row) {
  const id = tidyId(cellToText(row.id));
  const seats = seatsFromCell(row.participants);
  const games = slotsFromCell(row.games);
  if (!/^T[1-9]\d*$/.test(id) || !seats || !games) return null;
  return { id: id, name: cellToText(row.name), date: cellToDay(row.date), seats: seats, games: games, closed: cellToFlag(row.closed), active: cellToFlag(row.active) };
}

function playFromRow(row) {
  const id = cellToText(row.id);
  const gameId = cellToNumber(row.gameId);
  const results = resultsFromCell(row.results);
  if (!/^M[1-9]\d*$/.test(id) || !isWholeNumber(gameId) || !results) return null;
  return {
    id: id,
    gameId: gameId,
    date: cellToDay(row.date),
    eventId: tidyId(cellToText(row.eventId)),
    results: results,
    note: cellToText(row.note),
    source: cellToText(row.source),
    sheet: cellToText(row.sheet),
    active: cellToFlag(row.active),
    addedAt: cellToText(row.addedAt),
  };
}

// { tournament, issues }. A row that cannot be read is reported and left out; the rest still loads.
function readTournament(spreadsheet) {
  const issues = [];
  const read = function (name, fromRow) {
    const seen = {};
    return readOptionalTab(spreadsheet, name).map(function (row) {
      const item = fromRow(row);
      if (!item) issues.push(createIssue('warning', 'unreadable_row', 'Una fila de ' + name + ' no se pudo leer: «' + cellToText(row.id) + '».'));
      else if (seen[item.id]) issues.push(createIssue('warning', 'duplicate_id', 'En ' + name + ' el id ' + item.id + ' está repetido; se muestra solo el primero.'));
      if (!item || seen[item.id]) return null;
      seen[item.id] = true;
      return item;
    }).filter(function (item) { return item !== null; });
  };
  const ready = [TAB_PEOPLE, TAB_EVENTS, TAB_PLAYS].every(function (name) { return spreadsheet.getSheetByName(name) !== null; });
  return {
    tournament: { ready: ready, people: read(TAB_PEOPLE, personFromRow), events: read(TAB_EVENTS, eventFromRow), plays: read(TAB_PLAYS, playFromRow) },
    issues: issues,
  };
}

// The whole tournament, in one request. It needs no key.
function getTournament() {
  const opened = openSpreadsheet();
  if (opened.issue) return jsonResponse(false, null, [opened.issue], { action: 'getTournament' });
  const read = readTournament(opened.spreadsheet);
  return jsonResponse(true, read.tournament, read.issues, { action: 'getTournament' });
}

// --- Saving ---

// { sheet, header, rows: [{ rowNumber, row }] } of a tab that has every column it needs, or { issue }.
function tournamentTab(spreadsheet, name, columns) {
  const sheet = spreadsheet.getSheetByName(name);
  if (!sheet) return { issue: createIssue('error', 'missing_tab', 'Falta la pestaña ' + name + '.') };
  const values = sheet.getDataRange().getValues();
  const header = (values[0] || []).map(function (cell) { return String(cell); });
  const missing = columns.filter(function (column) { return header.indexOf(column) === -1; });
  if (missing.length > 0) return { issue: createIssue('error', 'missing_column', 'A la pestaña ' + name + ' le falta la columna ' + missing.join(', ') + '.') };
  const rows = [];
  for (let index = 1; index < values.length; index++) {
    if (values[index].some(function (cell) { return !isEmptyCell(cell); })) rows.push({ rowNumber: index + 1, row: keyedRow(header, values[index]) });
  }
  return { sheet: sheet, header: header, rows: rows };
}

// The row with this id, or undefined.
function tournamentRow(tab, id) {
  return tab.rows.filter(function (found) { return tidyId(cellToText(found.row.id)) === tidyId(id); })[0];
}

// The next id of a tab: the letter and one more than the highest number ever given. None is used again.
function nextTournamentId(tab, letter) {
  let highest = 0;
  tab.rows.forEach(function (found) {
    const match = new RegExp('^' + letter + '([1-9]\\d*)$').exec(tidyId(cellToText(found.row.id)));
    if (match) highest = Math.max(highest, Number(match[1]));
  });
  return letter + (highest + 1);
}

// The number the app made up for a row it adds. A save that got no answer is sent again with the same one, and it
// must add one row, not two: a play added twice would count its points twice.
function saveToken(payload) {
  const limits = TOURNAMENT_LIMITS.token;
  return typeof payload.token === 'string' && new RegExp('^[a-z0-9]{' + limits[0] + ',' + limits[1] + '}$').test(payload.token) ? payload.token : '';
}

// The row a save with this token already added, or undefined.
function rowOfToken(tab, token) {
  return tab.rows.filter(function (found) { return cellToText(found.row.token) === token; })[0];
}

// Adds a row at the end, whole. Text goes into plain-text cells, so «2026-12-20» stays a text and «P1» a name.
// Answers the row as it reads afterwards, keyed by header.
function appendTournamentRow(tab, cells) {
  const rowNumber = tab.sheet.getLastRow() + 1;
  if (rowNumber > tab.sheet.getMaxRows()) tab.sheet.insertRowsAfter(tab.sheet.getMaxRows(), 100);
  const line = tab.header.map(function (column) { return cells[column] === undefined ? '' : cells[column]; });
  line.forEach(function (cell, index) {
    if (typeof cell === 'string' && cell !== '') tab.sheet.getRange(rowNumber, index + 1).setNumberFormat('@');
  });
  tab.sheet.getRange(rowNumber, 1, 1, line.length).setValues([line]);
  SpreadsheetApp.flush();
  return keyedRow(tab.header, tab.sheet.getRange(rowNumber, 1, 1, tab.header.length).getValues()[0]);
}

// Writes the cells of a row that changed, and answers the row as it reads afterwards.
function rewriteTournamentRow(tab, found, cells) {
  Object.keys(cells).forEach(function (column) {
    if (!sameCell(found.row[column], cells[column])) writeCell(tab.sheet, found.rowNumber, tab.header, column, cells[column]);
  });
  SpreadsheetApp.flush();
  return keyedRow(tab.header, tab.sheet.getRange(found.rowNumber, 1, 1, tab.header.length).getValues()[0]);
}

// A text as it is kept: single spaces, nothing at the ends. '' when it is not a text.
function tidyText(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function isDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// true unless the request says otherwise; null when it says something that is not yes or no.
function flagOr(value, fallback) {
  if (value === undefined) return fallback;
  return typeof value === 'boolean' ? value : null;
}

function isNewRow(payload) {
  return payload.id === undefined || payload.id === null || payload.id === '';
}

// Saves the row a request describes: a new one when it has no id, the one with that id otherwise. `cells` is what
// the row holds, already checked; `stamp`, for the tabs that keep when a row was added and changed; `id`, the one a
// new row was asked to have, when the tab lets it be chosen. Answers the row as it reads afterwards.
function saveTournamentRow(tab, letter, payload, cells, stamp, id) {
  if (isNewRow(payload)) {
    const row = Object.assign({ id: id || nextTournamentId(tab, letter), token: saveToken(payload) }, cells, stamp ? { addedAt: stamp, updatedAt: stamp } : {});
    return appendTournamentRow(tab, row);
  }
  return rewriteTournamentRow(tab, tournamentRow(tab, payload.id), Object.assign({}, cells, stamp ? { updatedAt: stamp } : {}));
}

// What every save checks first: the tab, the row it names, and whether it is a save that already arrived.
// Answers { tab, found } to go on, { done } with the row a resent save already added, or { issues }.
function openSave(spreadsheet, payload, name, columns, notFound) {
  const tab = tournamentTab(spreadsheet, name, columns);
  if (tab.issue) return { issues: [tab.issue] };
  if (isNewRow(payload)) {
    const token = saveToken(payload);
    if (!token) return { issues: [createIssue('error', 'invalid_payload', 'Falta el número de este guardado (token).')] };
    const sent = rowOfToken(tab, token);
    return sent ? { done: sent.row } : { tab: tab, found: null };
  }
  const found = typeof payload.id === 'string' ? tournamentRow(tab, payload.id) : undefined;
  if (!found) return { issues: [createIssue('error', notFound, 'No existe «' + String(payload.id) + '» en ' + name + '.')] };
  return { tab: tab, found: found };
}

// payload: { id?, name, color, color2?, active?, token? }. `color2` is '' for none; left out, it stays as it was.
// Answers { person }.
function savePerson(spreadsheet, payload) {
  const open = openSave(spreadsheet, payload, TAB_PEOPLE, PEOPLE_COLUMNS, 'person_not_found');
  if (open.issues) return { issues: open.issues, data: null };
  if (open.done) return { issues: [], data: { person: personFromRow(open.done) } };

  const issues = [];
  const say = function (code, message) { issues.push(createIssue('error', code, message)); };
  const name = tidyText(payload.name);
  const active = flagOr(payload.active, true);
  // The second colour is another one: the same as the first says nothing, and is kept as none.
  const second = payload.color2 === undefined ? cellToText(open.found ? open.found.row.color2 : '') : payload.color2;
  const color2 = second === payload.color ? '' : second;
  if (name === '' || name.length > TOURNAMENT_LIMITS.name) say('invalid_value', 'name: va un nombre de hasta ' + TOURNAMENT_LIMITS.name + ' letras.');
  if (PERSON_COLORS.indexOf(payload.color) === -1) say('invalid_value', 'color: «' + payload.color + '» no es un color.');
  if (color2 !== '' && PERSON_COLORS.indexOf(color2) === -1) say('invalid_value', 'color2: «' + color2 + '» no es un color.');
  if (active === null) say('invalid_value', 'active: va sí o no.');
  const taken = open.tab.rows.some(function (other) { return other !== open.found && cellToText(other.row.name).toLowerCase() === name.toLowerCase(); });
  if (name !== '' && taken) say('name_taken', 'Ya hay una persona que se llama «' + name + '».');
  if (issues.length > 0) return { issues: issues, data: null };

  const row = saveTournamentRow(open.tab, 'P', payload, { name: name, color: payload.color, color2: color2, active: active });
  return { issues: [], data: { person: personFromRow(row) } };
}

// The ids a tab holds, as a set: { P1: true }.
function idsOf(spreadsheet, name) {
  const ids = {};
  readOptionalTab(spreadsheet, name).forEach(function (row) { ids[cellToText(row.id)] = true; });
  return ids;
}

// payload: { id?, number?, name, date, seats: [{ person, color }], games: [{ gameId, discipline }], closed?, active?, token? }.
// `number` is the one a new edition is asked to have: 2 makes it T2. Left out, it takes the next one. An edition
// keeps its id for good. Answers { event }.
function saveEvent(spreadsheet, payload) {
  const open = openSave(spreadsheet, payload, TAB_EVENTS, EVENT_COLUMNS, 'event_not_found');
  if (open.issues) return { issues: open.issues, data: null };
  if (open.done) return { issues: [], data: { event: eventFromRow(open.done) } };

  const issues = [];
  const say = function (code, message) { issues.push(createIssue('error', code, message)); };
  const name = tidyText(payload.name);
  const closed = flagOr(payload.closed, false);
  const active = flagOr(payload.active, true);
  if (name === '' || name.length > TOURNAMENT_LIMITS.eventName) say('invalid_value', 'name: va un nombre de hasta ' + TOURNAMENT_LIMITS.eventName + ' letras.');
  if (!isDay(payload.date)) say('invalid_value', 'date: va un día, como 2026-12-20.');
  if (closed === null || active === null) say('invalid_value', 'closed y active: va sí o no.');
  let asked = '';
  if (!open.found && payload.number !== undefined && payload.number !== null) {
    if (!isWholeNumber(payload.number) || payload.number < 1 || payload.number > TOURNAMENT_LIMITS.eventNumber) say('invalid_value', 'number: el número de la edición va de 1 a ' + TOURNAMENT_LIMITS.eventNumber + '.');
    else if (tournamentRow(open.tab, 'T' + payload.number)) say('id_taken', 'Ya hay una edición T' + payload.number + '. Un número no se usa dos veces, tampoco el de una edición borrada.');
    else asked = 'T' + payload.number;
  }

  const seats = Array.isArray(payload.seats) ? payload.seats : null;
  const games = Array.isArray(payload.games) ? payload.games : null;
  if (!seats || seats.length > TOURNAMENT_LIMITS.seats) say('invalid_value', 'seats: va la lista de quienes participan, ' + TOURNAMENT_LIMITS.seats + ' como mucho.');
  if (!games || games.length > TOURNAMENT_LIMITS.games) say('invalid_value', 'games: va la lista de juegos, ' + TOURNAMENT_LIMITS.games + ' como mucho.');
  if (issues.length > 0) return { issues: issues, data: null };

  const people = idsOf(spreadsheet, TAB_PEOPLE);
  const seated = {};
  seats.forEach(function (seat) {
    const person = seat && typeof seat === 'object' ? seat.person : undefined;
    if (typeof person !== 'string' || !people[person]) say('person_not_found', 'No existe la persona «' + String(person) + '».');
    else if (seated[person]) say('invalid_value', 'seats: ' + person + ' está dos veces.');
    else if (PERSON_COLORS.indexOf(seat.color) === -1) say('invalid_value', 'seats: «' + seat.color + '» no es un color.');
    seated[person] = true;
  });
  const owned = {};
  readTab(spreadsheet, TAB_GAMES, []).forEach(function (row) { const id = cellToNumber(row.id); if (id !== null) owned[String(id)] = true; });
  const planned = {};
  games.forEach(function (slot) {
    const gameId = slot && typeof slot === 'object' ? slot.gameId : undefined;
    if (!isWholeNumber(gameId) || !owned[String(gameId)]) say('game_not_found', 'No hay un juego con el número ' + String(gameId) + '.');
    else if (planned[gameId]) say('invalid_value', 'games: el juego ' + gameId + ' está dos veces.');
    else if (slot.discipline !== '' && DISCIPLINES.indexOf(slot.discipline) === -1) say('invalid_value', 'games: «' + slot.discipline + '» no es una disciplina.');
    planned[gameId] = true;
  });
  if (issues.length > 0) return { issues: issues.slice(0, 10), data: null };

  const row = saveTournamentRow(open.tab, 'T', payload, {
    name: name,
    date: payload.date,
    participants: seats.map(function (seat) { return seat.person + ':' + seat.color; }).join(' ' + LIST_SEPARATOR + ' '),
    games: games.map(function (slot) { return slot.gameId + ':' + slot.discipline; }).join(' ' + LIST_SEPARATOR + ' '),
    closed: closed,
    active: active,
  }, null, asked);
  return { issues: [], data: { event: eventFromRow(row) } };
}

// Up to two decimals: a half point is what two people tied share.
function isPoints(value) {
  return typeof value === 'number' && isFinite(value) && value >= 0 && value <= TOURNAMENT_LIMITS.points && Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;
}

// payload: { id?, gameId, date, eventId, results: [{ person, score, place, points }], note?, source?, sheet?, active?, token? }.
// `eventId` is '' for a play that belongs to no edition: then nobody has tournament points. Answers { play }.
function savePlay(spreadsheet, payload) {
  const open = openSave(spreadsheet, payload, TAB_PLAYS, PLAY_COLUMNS, 'play_not_found');
  if (open.issues) return { issues: open.issues, data: null };
  if (open.done) return { issues: [], data: { play: playFromRow(open.done) } };

  const issues = [];
  const say = function (code, message) { issues.push(createIssue('error', code, message)); };
  const before = open.found ? open.found.row : {};
  const note = payload.note === undefined ? cellToText(before.note) : tidyText(payload.note);
  const source = payload.source === undefined ? (cellToText(before.source) || PLAY_SOURCES[0]) : payload.source;
  const sheet = payload.sheet === undefined ? cellToText(before.sheet) : payload.sheet;
  const active = flagOr(payload.active, true);
  // A phone that read the tournament before the editions were T1, T2… still says E1.
  const eventId = typeof payload.eventId === 'string' ? tidyId(payload.eventId) : '';
  if (payload.eventId !== undefined && payload.eventId !== null && typeof payload.eventId !== 'string') say('invalid_value', 'eventId: va el id de una edición, o vacío.');
  const results = Array.isArray(payload.results) ? payload.results : null;

  const owned = {};
  readTab(spreadsheet, TAB_GAMES, []).forEach(function (row) { const id = cellToNumber(row.id); if (id !== null) owned[String(id)] = true; });
  if (!isWholeNumber(payload.gameId) || !owned[String(payload.gameId)]) say('game_not_found', 'No hay un juego con el número ' + String(payload.gameId) + '.');
  if (!isDay(payload.date)) say('invalid_value', 'date: va un día, como 2026-12-20.');
  if (typeof payload.note !== 'string' && payload.note !== undefined) say('invalid_value', 'note: va texto.');
  if (note.length > TOURNAMENT_LIMITS.note) say('invalid_value', 'note: hasta ' + TOURNAMENT_LIMITS.note + ' letras.');
  if (PLAY_SOURCES.indexOf(source) === -1) say('invalid_value', 'source: «' + source + '» no es de dónde puede venir una partida.');
  if (typeof sheet !== 'string' || sheet.length > TOURNAMENT_LIMITS.sheet) say('invalid_value', 'sheet: va la hoja del anotador, como texto.');
  if (active === null) say('invalid_value', 'active: va sí o no.');
  if (!results || results.length === 0 || results.length > TOURNAMENT_LIMITS.players) say('invalid_value', 'results: va cómo salió cada persona, ' + TOURNAMENT_LIMITS.players + ' como mucho.');

  // The edition, when the play names one: it has to exist, and everyone in the play has to be in it.
  let seats = null;
  if (eventId !== '') {
    const event = readOptionalTab(spreadsheet, TAB_EVENTS).map(eventFromRow).filter(function (candidate) { return candidate && candidate.id === eventId; })[0];
    if (!event) say('event_not_found', 'No existe la edición «' + String(eventId) + '».');
    else { seats = {}; event.seats.forEach(function (seat) { seats[seat.person] = true; }); }
  }
  if (issues.length > 0) return { issues: issues, data: null };

  const people = idsOf(spreadsheet, TAB_PEOPLE);
  const playing = {};
  let first = false;
  results.forEach(function (result) {
    const person = result && typeof result === 'object' ? result.person : undefined;
    if (typeof person !== 'string' || !people[person]) { say('person_not_found', 'No existe la persona «' + String(person) + '».'); return; }
    if (playing[person]) say('invalid_value', 'results: ' + person + ' está dos veces.');
    playing[person] = true;
    if (seats && !seats[person]) say('not_in_event', person + ' no participa de esa edición: hay que sumarla antes.');
    // A result has to read back as it was written: a number so small it is written «1e-7» would not.
    if (result.score !== null && (typeof result.score !== 'number' || !isFinite(result.score) || Math.abs(result.score) > TOURNAMENT_LIMITS.score || partNumber(String(result.score)) !== result.score)) say('invalid_value', 'results: el resultado de ' + person + ' va un número, o vacío.');
    if (!isWholeNumber(result.place) || result.place < 1 || result.place > results.length) say('invalid_value', 'results: el puesto de ' + person + ' va de 1 a ' + results.length + '.');
    if (result.place === 1) first = true;
    if (eventId !== '' ? !isPoints(result.points) : result.points !== null) say('invalid_value', eventId !== '' ? 'results: los puntos de torneo de ' + person + ' van de 0 a ' + TOURNAMENT_LIMITS.points + '.' : 'results: una partida sin edición no lleva puntos de torneo.');
  });
  if (issues.length === 0 && !first) say('invalid_value', 'results: nadie quedó en el primer puesto.');
  if (issues.length > 0) return { issues: issues.slice(0, 10), data: null };

  const part = function (value) { return value === null ? '' : String(value); };
  const row = saveTournamentRow(open.tab, 'M', payload, {
    gameId: payload.gameId,
    date: payload.date,
    eventId: eventId,
    results: results.map(function (result) { return [result.person, part(result.score), result.place, part(result.points)].join(':'); }).join(' ' + LIST_SEPARATOR + ' '),
    note: note,
    source: source,
    sheet: sheet,
    active: active,
  }, new Date().toISOString());
  return { issues: [], data: { play: playFromRow(row) } };
}
