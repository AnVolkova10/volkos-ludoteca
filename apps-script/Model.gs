// The whole collection, as the app reads it in one request: fields, options, games and related products.
// A row that cannot be read is reported and left out; the rest still loads.

function readCollection(spreadsheet) {
  const issues = [];
  const fields = readTab(spreadsheet, TAB_FIELDS, issues).map(function (row) { return readFixedRow(TAB_FIELDS, FIELD_COLUMNS, row); });
  const options = readTab(spreadsheet, TAB_OPTIONS, issues).map(function (row) { return readFixedRow(TAB_OPTIONS, OPTION_COLUMNS, row); });
  const related = readTab(spreadsheet, TAB_RELATED, issues).map(function (row) { return readFixedRow(TAB_RELATED, RELATED_COLUMNS, row); });

  const games = [];
  const seen = {};
  readTab(spreadsheet, TAB_GAMES, issues).forEach(function (row) {
    const id = cellToNumber(row.id);
    if (id === null || Math.floor(id) !== id) {
      issues.push(createIssue('warning', 'game_without_id', 'Un juego no tiene id: «' + cellToText(row.name) + '».'));
      return;
    }
    if (seen[id]) {
      issues.push(createIssue('warning', 'duplicate_id', 'El id ' + id + ' está repetido; se muestra solo el primero.'));
      return;
    }
    seen[id] = true;

    games.push(gameFromRow(id, row, fields, issues));
  });

  related.forEach(function (item) {
    if (!seen[item.gameId]) {
      issues.push(createIssue('warning', 'broken_reference', '«' + item.name + '» apunta a un juego que no existe (' + item.gameId + ').'));
    }
  });

  return { collection: { fields: fields, options: options, games: games, related: related }, issues: issues };
}

// A game as the app reads it, from its row keyed by header.
function gameFromRow(id, row, fields, issues) {
  const values = {};
  fields.forEach(function (field) {
    values[field.id] = readFieldValue(field, row[field.id]);
    if (field.type === 'number' && !isEmptyCell(row[field.id]) && values[field.id] === null) {
      issues.push(createIssue('warning', 'invalid_number', cellToText(row.name) + ': «' + row[field.id] + '» no es un número en ' + field.label + '.'));
    }
  });
  return {
    id: id,
    name: cellToText(row.name),
    emoji: cellToText(row.emoji),
    addedAt: cellToText(row.addedAt),
    updatedAt: cellToText(row.updatedAt),
    active: cellToFlag(row.active),
    relatedChecked: cellToFlag(row.relatedChecked),
    values: values,
  };
}

// Everything the app reads, in one request.
function getBootstrap() {
  const opened = openSpreadsheet();
  if (opened.issue) return jsonResponse(false, null, [opened.issue], { action: 'getBootstrap' });

  const read = readCollection(opened.spreadsheet);
  const blocked = read.issues.some(function (issue) { return issue.severity === 'error'; });
  return jsonResponse(!blocked, blocked ? null : read.collection, read.issues, { action: 'getBootstrap' });
}
