// Runs the Apps Script backend (apps-script/*.gs) in Node against an in-memory spreadsheet and the few Google
// services it uses. It proves the script's own logic; it cannot prove how Google's runtime behaves.
// The local backend (scripts/local-backend.mjs) and `npm run sheets -- check` run the same code through this.
import { readdirSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const SCRIPT_DIR = new URL('../../apps-script/', import.meta.url);
const isEmpty = cell => cell === '' || cell === null || cell === undefined;

// A tab as Sheets gives it: `getDataRange().getValues()` is a rectangle up to the last cell with something in it,
// with '' in every empty cell. An empty tab is one empty cell.
class FakeSheet {
  constructor(name, rows) {
    this.name = name;
    this.rows = rows.map(row => [...row]);
  }

  getName() { return this.name; }

  getDataRange() {
    const lastRow = this.rows.reduce((last, row, index) => (row.some(cell => !isEmpty(cell)) ? index + 1 : last), 0);
    const lastColumn = this.rows.reduce((max, row) => Math.max(max, row.reduce((last, cell, index) => (isEmpty(cell) ? last : index + 1), 0)), 0);
    const height = Math.max(1, lastRow);
    const width = Math.max(1, lastColumn);
    return {
      getValues: () => Array.from({ length: height }, (_, r) => Array.from({ length: width }, (_, c) => {
        const cell = this.rows[r]?.[c];
        return isEmpty(cell) ? '' : cell;
      })),
    };
  }
}

/**
 * The backend, loaded over `tabs` ({ TabName: rows, the first being the header }).
 * `properties` are the script's; `unreadable` makes opening the spreadsheet fail, as without authorisation.
 */
export function loadBackend({ tabs = {}, properties = { SPREADSHEET_ID: 'sheet-under-test' }, unreadable = false } = {}) {
  const sheets = new Map(Object.entries(tabs).map(([name, rows]) => [name, new FakeSheet(name, rows)]));
  const spreadsheet = { getName: () => 'In memory', getSheetByName: name => sheets.get(name) ?? null };
  const opened = [];
  const sandbox = {
    Date,
    console,
    SpreadsheetApp: {
      openById(id) {
        opened.push(id);
        if (unreadable) throw new Error('You do not have permission to access the requested document.');
        return spreadsheet;
      },
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: key => properties[key] ?? null }) },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: text => ({ text, mime: '', setMimeType(mime) { this.mime = mime; return this; }, getContent() { return this.text; } }),
    },
  };
  vm.createContext(sandbox);
  for (const file of readdirSync(SCRIPT_DIR).filter(name => name.endsWith('.gs')).sort()) {
    vm.runInContext(readFileSync(new URL(file, SCRIPT_DIR), 'utf8'), sandbox, { filename: file });
  }

  // Through JSON, like over the network: what comes back is plain data of this side, not of the sandbox.
  const parse = output => JSON.parse(output.getContent());
  return {
    opened,
    /** A value of the script, by name: `config('GAME_COLUMNS')`. */
    config: name => JSON.parse(JSON.stringify(vm.runInContext(name, sandbox))),
    run: source => vm.runInContext(source, sandbox),
    get: (action, parameters = {}) => parse(vm.runInContext('doGet', sandbox)({ parameter: { ...(action === undefined ? {} : { action }), ...parameters } })),
    post: (action, payload = {}) => parse(vm.runInContext('doPost', sandbox)({ postData: { contents: JSON.stringify({ action, payload }) } })),
  };
}
