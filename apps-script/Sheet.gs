// Opening the spreadsheet and reading a tab as rows keyed by their header.

// The property may hold the id or the whole address of the spreadsheet: both are taken.
function spreadsheetIdFrom(value) {
  const text = String(value || '').trim();
  const match = /\/d\/([A-Za-z0-9_-]+)/.exec(text);
  return match ? match[1] : text;
}

// { spreadsheet } or { issue }: a missing property and a spreadsheet that cannot be opened are different problems.
function openSpreadsheet() {
  const id = spreadsheetIdFrom(PropertiesService.getScriptProperties().getProperty(SPREADSHEET_PROPERTY));
  if (!id) {
    return { issue: createIssue('error', 'missing_spreadsheet_id', 'Falta la propiedad SPREADSHEET_ID en el script.') };
  }
  try {
    return { spreadsheet: SpreadsheetApp.openById(id) };
  } catch (error) {
    return { issue: createIssue('error', 'spreadsheet_unreadable', 'No se pudo abrir la planilla: revisar SPREADSHEET_ID y que el script esté autorizado.') };
  }
}

// A tab that may not be there: its rows, or none. Not having it is not an error.
function readOptionalTab(spreadsheet, name) {
  return spreadsheet.getSheetByName(name) ? readTab(spreadsheet, name, []) : [];
}

// Columns are found by their header: their order does not matter, and a column nobody knows is ignored.
// A row with every cell empty is skipped.
function readTab(spreadsheet, name, issues) {
  const sheet = spreadsheet.getSheetByName(name);
  if (!sheet) {
    issues.push(createIssue('error', 'missing_tab', 'Falta la pestaña ' + name + '.'));
    return [];
  }
  const values = sheet.getDataRange().getValues();
  const header = (values[0] || []).map(function (cell) { return String(cell); });
  return values.slice(1)
    .filter(function (row) { return row.some(function (cell) { return !isEmptyCell(cell); }); })
    .map(function (row) {
      const keyed = {};
      header.forEach(function (column, index) { if (column !== '') keyed[column] = row[index]; });
      return keyed;
    });
}
