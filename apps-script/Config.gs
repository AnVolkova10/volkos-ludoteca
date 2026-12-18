// Tab names, their columns and what a cell holds. Only literals: the other files read them inside functions.

const TAB_FIELDS = 'Fields';
const TAB_OPTIONS = 'Options';
const TAB_GAMES = 'Games';
const TAB_RELATED = 'Related';

// The columns each tab has. Games also has one column per row of Fields, named by the field's id.
const FIELD_COLUMNS = ['id', 'label', 'labelEs', 'type', 'group', 'order', 'optionSet', 'min', 'max', 'step', 'help', 'active'];
const OPTION_COLUMNS = ['set', 'label', 'labelEs', 'color', 'order', 'none', 'active'];
const GAME_COLUMNS = ['id', 'name', 'emoji', 'addedAt', 'updatedAt', 'active', 'relatedChecked'];
const RELATED_COLUMNS = ['id', 'gameId', 'category', 'name', 'year', 'status', 'note', 'link', 'order'];

// Columns that hold a number (empty is "not loaded", never 0) and columns that hold true or false.
// Fields.id is the one `id` that is text.
const NUMBER_COLUMNS = ['id', 'gameId', 'order', 'min', 'max', 'step', 'year'];
const FLAG_COLUMNS = ['active', 'none', 'relatedChecked'];

// Several options in one cell go joined by this. No option may contain it.
const LIST_SEPARATOR = '|';

// The script property with the spreadsheet: its id, or its whole address.
const SPREADSHEET_PROPERTY = 'SPREADSHEET_ID';

const DEBUG_MODE = false;
