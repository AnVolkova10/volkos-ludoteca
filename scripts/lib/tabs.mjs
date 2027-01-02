// The collection as the spreadsheet holds it: one tab per kind of row, a header row and plain cells.
// This is the writer; the reader is the backend itself (apps-script/Model.gs), and the tests check that what this
// writes, the backend reads back the same.
//
// Cells, as Sheets holds them: an empty cell for "not loaded" (never 0), a number, true/false, and text for
// everything else. A list is one text with its options joined.
export const LIST_SEPARATOR = ' | ';

export const FIELD_COLUMNS = ['id', 'label', 'labelEs', 'type', 'group', 'order', 'optionSet', 'min', 'max', 'step', 'help', 'active'];
export const OPTION_COLUMNS = ['set', 'label', 'labelEs', 'color', 'order', 'none', 'active'];
export const GAME_COLUMNS = ['id', 'name', 'emoji', 'addedAt', 'updatedAt', 'active', 'relatedChecked'];
export const RELATED_COLUMNS = ['id', 'gameId', 'category', 'name', 'year', 'status', 'note', 'link', 'order'];
export const TAB_NAMES = ['Fields', 'Options', 'Games', 'Related'];
/** Where each box of the 3D library stands. Optional: the importer never writes it, the app does. */
export const LAYOUT_TAB = 'Layout';
export const LAYOUT_COLUMNS = ['kind', 'gameId', 'x', 'y', 'upright'];

/**
 * The tournament: people, editions and plays (apps-script/Tournament.gs). Optional too: the app fills them. Every
 * column holds text but the ones named in TOURNAMENT_NOT_TEXT, which hold true or false, or a game's number.
 */
export const TOURNAMENT_TABS = {
  People: ['id', 'name', 'color', 'active', 'token', 'color2'],
  Events: ['id', 'name', 'date', 'participants', 'games', 'closed', 'active', 'token'],
  Plays: ['id', 'gameId', 'date', 'eventId', 'results', 'note', 'source', 'sheet', 'active', 'addedAt', 'updatedAt', 'token'],
};
export const TOURNAMENT_NOT_TEXT = ['active', 'closed', 'gameId'];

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

/** Only the collection of a seed file, without what the importer adds about itself. */
export function collectionOf(seed) {
  const { fields, options, games, related } = seed;
  return { fields, options, games, related };
}
