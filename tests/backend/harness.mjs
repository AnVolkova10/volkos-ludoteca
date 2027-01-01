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
  constructor(name, rows, maxRows = 1000) {
    this.name = name;
    this.rows = rows.map(row => [...row]);
    // How many rows the grid has: writing under the last one fails, as in Sheets, until rows are added.
    this.maxRows = Math.max(maxRows, rows.length);
    this.formats = new Map();
    this.writes = [];
  }

  getName() { return this.name; }

  getMaxRows() { return this.maxRows; }
  insertRowsAfter(after, count) { if (after > this.maxRows) throw new Error('Those rows are out of bounds.'); this.maxRows += count; return this; }

  // The last row with something in it, counting from 1; 0 for an empty tab.
  getLastRow() { return this.rows.reduce((last, row, index) => (row.some(cell => !isEmpty(cell)) ? index + 1 : last), 0); }

  // One cell or a block, counted from 1 as in Sheets. A text written into a cell is kept as given only when the cell
  // was made plain text first: `formats` records it, so a test can tell.
  getRange(row, column, height = 1, width = 1) {
    const range = {
      getValues: () => Array.from({ length: height }, (_, r) => Array.from({ length: width }, (_, c) => {
        const cell = this.rows[row - 1 + r]?.[column - 1 + c];
        return isEmpty(cell) ? '' : cell;
      })),
      setNumberFormat: format => { this.formats.set(`${row}:${column}`, format); return range; },
      clearContent: () => {
        for (let r = 0; r < height; r += 1) for (let c = 0; c < width; c += 1) if (this.rows[row - 1 + r]) this.rows[row - 1 + r][column - 1 + c] = '';
        return range;
      },
      setValues: values => {
        if (values.length !== height || values.some(cells => cells.length !== width)) throw new Error('The number of rows or columns in the data does not match the range.');
        if (row + height - 1 > this.maxRows) throw new Error('The coordinates of the range are outside the dimensions of the sheet.');
        values.forEach((cells, r) => {
          while (this.rows.length < row + r) this.rows.push([]);
          const target = this.rows[row - 1 + r];
          cells.forEach((value, c) => { while (target.length < column + c) target.push(''); target[column - 1 + c] = value; });
        });
        this.writes.push({ row, column, values });
        return range;
      },
      setValue: value => {
        while (this.rows.length < row) this.rows.push([]);
        const cells = this.rows[row - 1];
        while (cells.length < column) cells.push('');
        cells[column - 1] = value;
        this.writes.push({ row, column, value });
        return range;
      },
    };
    return range;
  }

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
 * `properties` are the script's; `unreadable` makes opening the spreadsheet fail, as without authorisation;
 * `busy` makes the lock never come free, as while another save is running; `maxRows` is how many rows each tab's
 * grid has.
 */
export function loadBackend({ tabs = {}, properties = { SPREADSHEET_ID: 'sheet-under-test' }, unreadable = false, busy = false, maxRows } = {}) {
  const sheets = new Map(Object.entries(tabs).map(([name, rows]) => [name, new FakeSheet(name, rows, maxRows)]));
  const spreadsheet = { getName: () => 'In memory', getSheetByName: name => sheets.get(name) ?? null };
  const opened = [];
  const locks = { taken: 0, released: 0 };
  // The script's properties, as text, the way Apps Script keeps them.
  const store = Object.fromEntries(Object.entries(properties).map(([key, value]) => [key, String(value)]));
  // The script's cache: quick, and Google may empty it whenever it likes.
  const cache = {};
  const reads = { count: 0 };
  const sandbox = {
    Date,
    console,
    LockService: { getScriptLock: () => ({ tryLock: () => { if (busy) return false; locks.taken += 1; return true; }, releaseLock: () => { locks.released += 1; } }) },
    SpreadsheetApp: {
      flush() {},
      openById(id) {
        opened.push(id);
        if (unreadable) throw new Error('You do not have permission to access the requested document.');
        return spreadsheet;
      },
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: key => { reads.count += 1; return store[key] ?? null; },
        setProperty: (key, value) => { if (String(value).length > 9000) throw new Error('Argument too large: value'); store[key] = String(value); },
        deleteProperty: key => { delete store[key]; },
        getKeys: () => Object.keys(store),
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: key => cache[key] ?? null,
        put: (key, value) => { cache[key] = String(value); },
        remove: key => { delete cache[key]; },
      }),
    },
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
    locks,
    /** The script's properties as they are now. */
    properties: () => ({ ...store }),
    /** How many times a script property was read: Google allows a number of them a day. */
    propertyReads: () => reads.count,
    /** Empties the script's cache, as Google does when it likes. */
    emptyCache: () => { for (const key of Object.keys(cache)) delete cache[key]; },
    /** The rows of a tab as they are now, and what was written to it: [{ row, column, value }]. */
    rows: name => sheets.get(name).rows.map(row => [...row]),
    writes: name => [...sheets.get(name).writes],
    formats: name => new Map(sheets.get(name).formats),
    /** A value of the script, by name: `config('GAME_COLUMNS')`. */
    config: name => JSON.parse(JSON.stringify(vm.runInContext(name, sandbox))),
    run: source => vm.runInContext(source, sandbox),
    get: (action, parameters = {}) => parse(vm.runInContext('doGet', sandbox)({ parameter: { ...(action === undefined ? {} : { action }), ...parameters } })),
    post: (action, payload = {}, key) => parse(vm.runInContext('doPost', sandbox)({ postData: { contents: JSON.stringify({ action, payload, key }) } })),
    /** A POST with this exact body, as text. */
    postRaw: contents => parse(vm.runInContext('doPost', sandbox)({ postData: { contents } })),
  };
}
