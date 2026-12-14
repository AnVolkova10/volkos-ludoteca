// The collection as the spreadsheet holds it: one tab per kind of row, a header row and plain cells. This is the
// contract the Apps Script backend of Sprint 1 reads and writes; until it exists, the local backend uses these two
// functions, and the tests check that nothing is lost on the way there and back.
//
// Cells, as Sheets gives them (`getValues()`): an empty cell is '', a number is a number, a checkbox is true/false,
// and everything else is text. So "not loaded" is '' and never 0, and a list is one text with its options joined.
export const LIST_SEPARATOR = ' | ';

const FIELD_COLUMNS = ['id', 'label', 'labelEs', 'type', 'group', 'order', 'optionSet', 'min', 'max', 'step', 'help', 'active'];
const OPTION_COLUMNS = ['set', 'label', 'labelEs', 'color', 'order', 'none', 'active'];
const GAME_COLUMNS = ['id', 'name', 'emoji', 'addedAt', 'updatedAt', 'active', 'relatedChecked'];
const RELATED_COLUMNS = ['id', 'gameId', 'category', 'name', 'year', 'status', 'note', 'link', 'order'];

const NUMBERS = new Set(['order', 'min', 'max', 'step', 'id', 'gameId', 'year']);
const FLAGS = new Set(['active', 'none', 'relatedChecked']);
const TEXT_IDS = new Set(['Fields.id']);

const cell = value => (value === null || value === undefined ? '' : Array.isArray(value) ? value.join(LIST_SEPARATOR) : value);
const rowsOf = (columns, items) => [columns, ...items.map(item => columns.map(column => cell(item[column])))];

export function seedToTabs(seed) {
  const fieldIds = seed.fields.map(field => field.id);
  return {
    Fields: rowsOf(FIELD_COLUMNS, seed.fields),
    Options: rowsOf(OPTION_COLUMNS, seed.options),
    Games: [
      [...GAME_COLUMNS, ...fieldIds],
      ...seed.games.map(game => [...GAME_COLUMNS.map(column => cell(game[column])), ...fieldIds.map(id => cell(game.values[id]))]),
    ],
    Related: rowsOf(RELATED_COLUMNS, seed.related),
  };
}

const isEmpty = value => value === '' || value === null || value === undefined;
const toNumber = value => (isEmpty(value) ? null : Number(value));
const toFlag = value => value === true || String(value).toUpperCase() === 'TRUE';
const toText = value => (isEmpty(value) ? '' : String(value));

// Columns are found by their header: the order does not matter, and a column nobody knows is ignored.
function readRows(tab, name, issues) {
  const [header = [], ...rows] = tab ?? [];
  if (!tab) issues.push({ severity: 'error', code: 'missing_tab', message: `Falta la pestaña ${name}.` });
  return rows
    .filter(row => row.some(value => !isEmpty(value)))
    .map(row => Object.fromEntries(header.map((column, index) => [String(column), row[index]])));
}

function typed(tabName, columns, row) {
  return Object.fromEntries(columns.map(column => {
    const value = row[column];
    if (TEXT_IDS.has(`${tabName}.${column}`)) return [column, toText(value)];
    if (FLAGS.has(column)) return [column, toFlag(value)];
    if (NUMBERS.has(column)) return [column, toNumber(value)];
    return [column, toText(value)];
  }));
}

export function readFieldValue(field, value) {
  switch (field.type) {
    case 'check': return toFlag(value);
    case 'number': {
      if (isEmpty(value)) return null;
      const number = Number(value);
      return Number.isFinite(number) ? number : null;
    }
    case 'multi': return isEmpty(value) ? [] : String(value).split(LIST_SEPARATOR.trim()).map(part => part.trim()).filter(Boolean);
    case 'select': return isEmpty(value) ? null : String(value);
    default: return toText(value);
  }
}

// What the app reads in one request: `{ fields, options, games, related }`, plus the rows it could not read.
export function tabsToCollection(tabs) {
  const issues = [];
  const fields = readRows(tabs.Fields, 'Fields', issues).map(row => typed('Fields', FIELD_COLUMNS, row));
  const options = readRows(tabs.Options, 'Options', issues).map(row => typed('Options', OPTION_COLUMNS, row));
  const related = readRows(tabs.Related, 'Related', issues).map(row => typed('Related', RELATED_COLUMNS, row));

  const games = [];
  const seen = new Set();
  for (const row of readRows(tabs.Games, 'Games', issues)) {
    const id = toNumber(row.id);
    if (id === null || !Number.isInteger(id)) {
      issues.push({ severity: 'warning', code: 'game_without_id', message: `Un juego no tiene id: «${toText(row.name)}».` });
      continue;
    }
    if (seen.has(id)) {
      issues.push({ severity: 'warning', code: 'duplicate_id', message: `El id ${id} está repetido; se muestra solo el primero.` });
      continue;
    }
    seen.add(id);
    const values = {};
    for (const field of fields) {
      values[field.id] = readFieldValue(field, row[field.id]);
      if (field.type === 'number' && !isEmpty(row[field.id]) && values[field.id] === null) {
        issues.push({ severity: 'warning', code: 'invalid_number', message: `${toText(row.name)}: «${row[field.id]}» no es un número en ${field.label}.` });
      }
    }
    games.push({
      id,
      name: toText(row.name),
      emoji: toText(row.emoji),
      addedAt: toText(row.addedAt),
      updatedAt: toText(row.updatedAt),
      active: toFlag(row.active),
      relatedChecked: toFlag(row.relatedChecked),
      values,
    });
  }

  for (const item of related) {
    if (!seen.has(item.gameId)) issues.push({ severity: 'warning', code: 'broken_reference', message: `«${item.name}» apunta a un juego que no existe (${item.gameId}).` });
  }
  return { collection: { fields, options, games, related }, issues };
}
