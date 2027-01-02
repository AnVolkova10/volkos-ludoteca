// Tab names, their columns and what a cell holds. Only literals: the other files read them inside functions.

const TAB_FIELDS = 'Fields';
const TAB_OPTIONS = 'Options';
const TAB_GAMES = 'Games';
const TAB_RELATED = 'Related';
// Where each box stands in the 3D library. The tab is optional: without it, or empty, there is no layout yet.
const TAB_LAYOUT = 'Layout';

// The columns each tab has. Games also has one column per row of Fields, named by the field's id.
const FIELD_COLUMNS = ['id', 'label', 'labelEs', 'type', 'group', 'order', 'optionSet', 'min', 'max', 'step', 'help', 'active'];
const OPTION_COLUMNS = ['set', 'label', 'labelEs', 'color', 'order', 'none', 'active'];
const GAME_COLUMNS = ['id', 'name', 'emoji', 'addedAt', 'updatedAt', 'active', 'relatedChecked'];
const RELATED_COLUMNS = ['id', 'gameId', 'category', 'name', 'year', 'status', 'note', 'link', 'order'];
// One row of kind «room» (x: how wide the bookcase is inside, in mm; y: how many shelves), and one of kind «box» per
// game that has a place (x and y: its left-bottom corner, in mm; upright: standing or lying).
const LAYOUT_COLUMNS = ['kind', 'gameId', 'x', 'y', 'upright'];
// The most a layout may say, so a broken request cannot fill the tab with nonsense.
const LAYOUT_LIMITS = { inner: [300, 6000], shelves: [1, 40], place: 100000 };

// The tournament: people, editions and plays (apps-script/Tournament.gs). The three tabs are optional: without them
// there is no tournament yet, and the collection reads the same.
const TAB_PEOPLE = 'People';
const TAB_EVENTS = 'Events';
const TAB_PLAYS = 'Plays';
// Their ids are text and never used again: P1, T1, M1. `token` is a number the app makes up for each row it adds: a
// save that arrives twice adds one row. In a cell with several things, they go joined by LIST_SEPARATOR:
// participants is «P1:red | P2:green»; games, «60:strategy | 12:»; results, «P1:240:1:4 | P4::2:3», which is
// person : what the game counted (empty when not noted) : place : tournament points (empty outside an edition).
// `color2` is the colour a person takes when theirs is not in the game, or someone else has it; empty when none.
// `sheet` is what happened inside a play, line by line, as the app writes it (src/domain/tournament.ts): text.
const PEOPLE_COLUMNS = ['id', 'name', 'color', 'active', 'token', 'color2'];
const EVENT_COLUMNS = ['id', 'name', 'date', 'participants', 'games', 'closed', 'active', 'token'];
const PLAY_COLUMNS = ['id', 'gameId', 'date', 'eventId', 'results', 'note', 'source', 'sheet', 'active', 'addedAt', 'updatedAt', 'token'];
// The colours a person can wear and the disciplines (ten since 2/1/2027, with creativity): the app's own lists (src/domain/tournament.ts). The
// colours are the ones the pieces of a game come in, and no shade of them: a light blue piece is blue.
const PERSON_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'black', 'white', 'gray'];
const DISCIPLINES = ['dexterity', 'strategy', 'tactics', 'risk', 'wit', 'creativity', 'knowledge', 'logic', 'social', 'memory'];
// Where a play came from: loaded by hand, or sent by the scorekeeper of a game.
const PLAY_SOURCES = ['manual', 'flip7', 'torito', 'bleff'];
// The most a row may say, so a broken request cannot fill a tab with nonsense.
const TOURNAMENT_LIMITS = { name: 24, eventName: 60, note: 300, seats: 30, games: 30, players: 30, sheet: 20000, points: 999, score: 1000000000, eventNumber: 9999, token: [12, 64] };

// Columns that hold a number (empty is "not loaded", never 0) and columns that hold true or false.
// Fields.id is the one `id` that is text.
const NUMBER_COLUMNS = ['id', 'gameId', 'order', 'min', 'max', 'step', 'year', 'x', 'y'];
const FLAG_COLUMNS = ['active', 'none', 'relatedChecked', 'upright'];

// Several options in one cell go joined by this. No option may contain it.
const LIST_SEPARATOR = '|';

// The script property with the spreadsheet: its id, or its whole address.
const SPREADSHEET_PROPERTY = 'SPREADSHEET_ID';

// The script property with the key that lets a request save. Reading never asks for it.
// Without the property nothing can be saved: an empty key is never "open".
const WRITE_KEY_PROPERTY = 'WRITE_KEY';

// What a save may change besides the fields. A game's id, addedAt and updatedAt are never taken from a request.
const GAME_EDITABLE = ['name', 'emoji', 'active', 'relatedChecked'];
const RELATED_EDITABLE = ['category', 'name', 'year', 'status', 'note', 'link', 'order'];

// The option sets of a related product's two classifications.
const RELATED_OPTION_SETS = { category: 'relatedCategory', status: 'relatedStatus' };

// The option that means "looked for, and there is none". A link field takes it too.
const NONE_VALUE = '-';

// How long a save waits for another one to finish before it answers "busy".
const LOCK_WAIT_MS = 20000;

const DEBUG_MODE = false;
