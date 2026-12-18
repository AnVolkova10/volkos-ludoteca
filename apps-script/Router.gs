// Entry points. Sprint 1 only reads: the one action is getBootstrap. Saving arrives with the admin key (Sprint 2).

function doGet(e) {
  const action = String((e && e.parameter && e.parameter.action) || '');
  try {
    if (!action) return refusal(action, 'missing_action', 'Falta el parámetro action.');
    if (action === 'getBootstrap') return getBootstrap();
    return refusal(action, 'unsupported_action', 'Acción no soportada: ' + action + '.');
  } catch (error) {
    return jsonResponse(false, null, [createIssue('error', 'internal_error', 'Ocurrió un error inesperado en Apps Script.')], {
      action: action,
      debug: DEBUG_MODE ? String(error && error.stack ? error.stack : error) : undefined,
    });
  }
}

function doPost() {
  return refusal('', 'unsupported_action', 'Todavía no se puede guardar desde la app.');
}

// Run this once from the Apps Script editor: Google asks for permission to open the spreadsheet, and from then on
// the web app can read it. It says the spreadsheet's name in the execution log, or what is wrong.
function authorize() {
  const opened = openSpreadsheet();
  const message = opened.issue ? opened.issue.message : opened.spreadsheet.getName();
  console.log(opened.issue ? 'No se pudo abrir la planilla: ' + message : 'Listo. La planilla es «' + message + '».');
  return message;
}
