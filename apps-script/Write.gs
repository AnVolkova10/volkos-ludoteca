// Saving. A save changes the cells it names in one row and nothing else, and it is all or nothing: one value that
// does not fit and no cell is written. The answer is the row as it reads afterwards.

// { sheet, header, rowNumber, row } of the row whose `id` cell is the given number, or null. Rows count from 1.
function findRowById(spreadsheet, tabName, id) {
  const sheet = spreadsheet.getSheetByName(tabName);
  if (!sheet) return null;
  const values = sheet.getDataRange().getValues();
  const header = (values[0] || []).map(function (cell) { return String(cell); });
  const idColumn = header.indexOf('id');
  if (idColumn === -1) return null;
  for (let index = 1; index < values.length; index++) {
    if (cellToNumber(values[index][idColumn]) === id) {
      return { sheet: sheet, header: header, rowNumber: index + 1, row: keyedRow(header, values[index]) };
    }
  }
  return null;
}

function keyedRow(header, cells) {
  const keyed = {};
  header.forEach(function (column, index) { if (column !== '') keyed[column] = cells[index]; });
  return keyed;
}

function isWholeNumber(value) {
  return typeof value === 'number' && isFinite(value) && Math.floor(value) === value;
}

function isLinkValue(value) {
  return typeof value === 'string' && (value === '' || value === NONE_VALUE || /^https?:\/\/\S+$/.test(value));
}

// The labels a set of options offers.
function optionLabels(options, set) {
  return options.filter(function (option) { return option.set === set; }).map(function (option) { return option.label; });
}

// What is wrong with a value for a field, in words, or '' when it fits. null always fits a number or a select: it
// empties the cell, which is "not loaded", never 0.
function fieldValueProblem(field, value, options) {
  switch (field.type) {
    case 'check':
      return typeof value === 'boolean' ? '' : 'va sí o no';
    case 'number':
      if (value === null) return '';
      if (typeof value !== 'number' || !isFinite(value)) return 'va un número';
      if (field.min !== null && value < field.min) return 'el mínimo es ' + field.min;
      if (field.max !== null && value > field.max) return 'el máximo es ' + field.max;
      // By halves when the field says so; a whole number otherwise.
      if (field.step !== null && field.step > 0 && field.step < 1) {
        const steps = (value - (field.min === null ? 0 : field.min)) / field.step;
        return Math.abs(steps - Math.round(steps)) < 1e-9 ? '' : 'va de a ' + field.step;
      }
      return isWholeNumber(value) ? '' : 'va un número entero';
    case 'select':
      if (value === null) return '';
      if (typeof value !== 'string' || value === '') return 'va una opción';
      return optionLabels(options, field.optionSet).indexOf(value) === -1 ? '«' + value + '» no es una opción' : '';
    case 'multi': {
      if (!Array.isArray(value)) return 'va una lista de opciones';
      const known = optionLabels(options, field.optionSet);
      const seen = {};
      for (let index = 0; index < value.length; index++) {
        const label = value[index];
        if (typeof label !== 'string' || known.indexOf(label) === -1) return '«' + label + '» no es una opción';
        if (seen[label]) return '«' + label + '» está repetida';
        seen[label] = true;
      }
      return '';
    }
    case 'link':
      return isLinkValue(value) ? '' : 'va un link que empiece con http, o «-» si no hay';
    default:
      return typeof value === 'string' ? '' : 'va texto';
  }
}

// What goes in the cell: an empty cell for "not loaded", a number, true or false, or text.
function cellFromValue(value) {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.join(' ' + LIST_SEPARATOR + ' ');
  return typeof value === 'string' ? value.trim() : value;
}

// Text goes into a plain-text cell, so Sheets never turns «8+», «12/3» or a date into something else.
// An emptied cell keeps the format it had: a number that is cleared must still take a number later.
function writeCell(sheet, rowNumber, header, column, cell) {
  const range = sheet.getRange(rowNumber, header.indexOf(column) + 1);
  if (typeof cell === 'string' && cell !== '') range.setNumberFormat('@');
  range.setValue(cell);
}

function sameCell(now, next) {
  if (isEmptyCell(now) && isEmptyCell(next)) return true;
  if (typeof next === 'boolean') return cellToFlag(now) === next && !isEmptyCell(now);
  if (typeof next === 'number') return cellToNumber(now) === next;
  return cellToText(now) === String(next);
}

function changesOf(payload) {
  const changes = payload.changes;
  return changes && typeof changes === 'object' && !Array.isArray(changes) ? changes : null;
}

// payload: { id, changes: { fieldId or name/emoji/active/relatedChecked: value } }. Answers { game }.
function updateGame(spreadsheet, payload) {
  const issues = [];
  const refuse = function (code, message) { issues.push(createIssue('error', code, message)); return { issues: issues, data: null }; };
  const changes = changesOf(payload);
  if (!isWholeNumber(payload.id) || !changes) return refuse('invalid_payload', 'Falta el id del juego o lo que cambia.');

  const readIssues = [];
  const fields = readTab(spreadsheet, TAB_FIELDS, readIssues).map(function (row) { return readFixedRow(TAB_FIELDS, FIELD_COLUMNS, row); });
  const options = readTab(spreadsheet, TAB_OPTIONS, readIssues).map(function (row) { return readFixedRow(TAB_OPTIONS, OPTION_COLUMNS, row); });
  const blocking = readIssues.filter(function (issue) { return issue.severity === 'error'; });
  if (blocking.length > 0) return { issues: blocking, data: null };

  const found = findRowById(spreadsheet, TAB_GAMES, payload.id);
  if (!found) return refuse('game_not_found', 'No hay un juego con el número ' + payload.id + '.');

  const cells = {};
  Object.keys(changes).forEach(function (key) {
    const value = changes[key];
    const say = function (problem) { issues.push(createIssue('error', 'invalid_value', key + ': ' + problem + '.')); };
    if (found.header.indexOf(key) === -1) {
      issues.push(createIssue('error', 'unknown_field', 'No existe el campo «' + key + '».'));
    } else if (key === 'name') {
      if (typeof value !== 'string' || value.trim() === '') say('el nombre no puede quedar vacío');
    } else if (key === 'emoji') {
      if (typeof value !== 'string') say('va texto');
    } else if (GAME_EDITABLE.indexOf(key) !== -1) {
      if (typeof value !== 'boolean') say('va sí o no');
    } else {
      const field = fields.filter(function (candidate) { return candidate.id === key; })[0];
      if (!field) issues.push(createIssue('error', 'unknown_field', 'No existe el campo «' + key + '».'));
      else {
        const problem = fieldValueProblem(field, value, options);
        if (problem) say(problem);
      }
    }
    cells[key] = cellFromValue(value);
  });
  if (issues.length > 0) return { issues: issues, data: null };

  const changed = Object.keys(cells).filter(function (key) { return !sameCell(found.row[key], cells[key]); });
  changed.forEach(function (key) { writeCell(found.sheet, found.rowNumber, found.header, key, cells[key]); });
  if (changed.length > 0 && found.header.indexOf('updatedAt') !== -1) {
    writeCell(found.sheet, found.rowNumber, found.header, 'updatedAt', new Date().toISOString());
  }
  SpreadsheetApp.flush();

  const after = found.sheet.getRange(found.rowNumber, 1, 1, found.header.length).getValues()[0];
  return { issues: [], data: { game: gameFromRow(payload.id, keyedRow(found.header, after), fields, []), changed: changed } };
}

// payload: { id, changes: { category, name, year, status, note, link or order: value } }. Answers { related }.
function updateRelated(spreadsheet, payload) {
  const issues = [];
  const refuse = function (code, message) { issues.push(createIssue('error', code, message)); return { issues: issues, data: null }; };
  const changes = changesOf(payload);
  if (!isWholeNumber(payload.id) || !changes) return refuse('invalid_payload', 'Falta el id del relacionado o lo que cambia.');

  const readIssues = [];
  const options = readTab(spreadsheet, TAB_OPTIONS, readIssues).map(function (row) { return readFixedRow(TAB_OPTIONS, OPTION_COLUMNS, row); });
  const blocking = readIssues.filter(function (issue) { return issue.severity === 'error'; });
  if (blocking.length > 0) return { issues: blocking, data: null };

  const found = findRowById(spreadsheet, TAB_RELATED, payload.id);
  if (!found) return refuse('related_not_found', 'No hay un relacionado con el id ' + payload.id + '.');

  const cells = {};
  Object.keys(changes).forEach(function (key) {
    const value = changes[key];
    const say = function (problem) { issues.push(createIssue('error', 'invalid_value', key + ': ' + problem + '.')); };
    if (RELATED_EDITABLE.indexOf(key) === -1 || found.header.indexOf(key) === -1) {
      issues.push(createIssue('error', 'unknown_field', 'No existe el campo «' + key + '».'));
    } else if (RELATED_OPTION_SETS[key]) {
      if (typeof value !== 'string' || optionLabels(options, RELATED_OPTION_SETS[key]).indexOf(value) === -1) say('«' + value + '» no es una opción');
    } else if (key === 'name') {
      if (typeof value !== 'string' || value.trim() === '') say('el nombre no puede quedar vacío');
    } else if (key === 'year') {
      if (value !== null && !isWholeNumber(value)) say('va un año, o vacío');
    } else if (key === 'order') {
      if (!isWholeNumber(value)) say('va un número entero');
    } else if (key === 'link') {
      if (typeof value !== 'string' || (value !== '' && !/^https?:\/\/\S+$/.test(value))) say('va un link que empiece con http');
    } else if (typeof value !== 'string') {
      say('va texto');
    }
    cells[key] = cellFromValue(value);
  });
  if (issues.length > 0) return { issues: issues, data: null };

  const changed = Object.keys(cells).filter(function (key) { return !sameCell(found.row[key], cells[key]); });
  changed.forEach(function (key) { writeCell(found.sheet, found.rowNumber, found.header, key, cells[key]); });
  SpreadsheetApp.flush();

  const after = found.sheet.getRange(found.rowNumber, 1, 1, found.header.length).getValues()[0];
  return { issues: [], data: { related: readFixedRow(TAB_RELATED, RELATED_COLUMNS, keyedRow(found.header, after)), changed: changed } };
}

// payload: { inner, shelves, spots: { gameId: [x, y, upright] } }: where every box of the 3D library stands.
// The whole layout is written at once, in one request: the tab is emptied under its header and filled again.
// Answers { layout }, as it reads afterwards.
function saveLayout(spreadsheet, payload) {
  const issues = [];
  const refuse = function (code, message) { issues.push(createIssue('error', code, message)); return { issues: issues, data: null }; };
  const within = function (value, limits) { return isWholeNumber(value) && value >= limits[0] && value <= limits[1]; };
  const spots = payload.spots;
  if (!within(payload.inner, LAYOUT_LIMITS.inner) || !within(payload.shelves, LAYOUT_LIMITS.shelves) || !spots || typeof spots !== 'object' || Array.isArray(spots)) {
    return refuse('invalid_payload', 'Falta el mueble (ancho y estantes) o el lugar de las cajas.');
  }

  const sheet = spreadsheet.getSheetByName(TAB_LAYOUT);
  if (!sheet) return refuse('missing_tab', 'Falta la pestaña ' + TAB_LAYOUT + '.');
  const header = (sheet.getDataRange().getValues()[0] || []).map(function (cell) { return String(cell); });
  const missing = LAYOUT_COLUMNS.filter(function (column) { return header.indexOf(column) === -1; });
  if (missing.length > 0) return refuse('missing_column', 'A la pestaña ' + TAB_LAYOUT + ' le falta la columna ' + missing.join(', ') + '.');

  // Only games that exist get a place.
  const games = {};
  readTab(spreadsheet, TAB_GAMES, []).forEach(function (row) { const id = cellToNumber(row.id); if (id !== null) games[String(id)] = true; });
  const rows = [{ kind: 'room', gameId: '', x: payload.inner, y: payload.shelves, upright: '' }];
  Object.keys(spots).forEach(function (key) {
    const spot = spots[key];
    const fits = Array.isArray(spot) && spot.length === 3 && within(spot[0], [0, LAYOUT_LIMITS.place]) && within(spot[1], [0, LAYOUT_LIMITS.place]) && (spot[2] === 0 || spot[2] === 1);
    if (!games[key] || String(Number(key)) !== key) issues.push(createIssue('error', 'game_not_found', 'No hay un juego con el número ' + key + '.'));
    else if (!fits) issues.push(createIssue('error', 'invalid_value', 'El lugar del juego ' + key + ' no es [x, y, parada]: ' + JSON.stringify(spot) + '.'));
    else rows.push({ kind: 'box', gameId: Number(key), x: spot[0], y: spot[1], upright: spot[2] === 1 });
  });
  if (issues.length > 0) return { issues: issues.slice(0, 10), data: null };

  const width = header.length;
  const last = sheet.getLastRow();
  if (last > 1) sheet.getRange(2, 1, last - 1, width).clearContent();
  sheet.getRange(2, 1, rows.length, width).setValues(rows.map(function (row) {
    return header.map(function (column) { return LAYOUT_COLUMNS.indexOf(column) === -1 ? '' : row[column]; });
  }));
  SpreadsheetApp.flush();
  return { issues: [], data: { layout: readLayout(spreadsheet) } };
}
