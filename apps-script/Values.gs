// How a cell reads. Sheets gives '' for an empty cell, a number, true/false, a Date or text.
// Empty is never 0: a number nobody loaded stays empty.

function isEmptyCell(value) {
  return value === '' || value === null || value === undefined;
}

function cellToNumber(value) {
  if (isEmptyCell(value)) return null;
  const number = Number(value);
  return isFinite(number) ? number : null;
}

function cellToFlag(value) {
  return value === true || String(value).toUpperCase() === 'TRUE';
}

// A cell someone turned into a date by hand still reads as the text the app expects.
function cellToText(value) {
  if (isEmptyCell(value)) return '';
  if (Object.prototype.toString.call(value) === '[object Date]') return value.toISOString();
  return String(value);
}

function cellToList(value) {
  if (isEmptyCell(value)) return [];
  return String(value).split(LIST_SEPARATOR)
    .map(function (part) { return part.trim(); })
    .filter(function (part) { return part !== ''; });
}

// A game's value for a field, by the field's type.
function readFieldValue(field, value) {
  switch (field.type) {
    case 'check': return cellToFlag(value);
    case 'number': return cellToNumber(value);
    case 'multi': return cellToList(value);
    case 'select': return isEmptyCell(value) ? null : String(value);
    default: return cellToText(value);
  }
}

// A row of one of the fixed tabs, typed by its columns.
function readFixedRow(tabName, columns, row) {
  const typed = {};
  columns.forEach(function (column) {
    const value = row[column];
    if (tabName === TAB_FIELDS && column === 'id') typed[column] = cellToText(value);
    else if (FLAG_COLUMNS.indexOf(column) !== -1) typed[column] = cellToFlag(value);
    else if (NUMBER_COLUMNS.indexOf(column) !== -1) typed[column] = cellToNumber(value);
    else typed[column] = cellToText(value);
  });
  return typed;
}
