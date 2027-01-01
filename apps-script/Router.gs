// The web app's two doors. Reading is open; saving asks for the key.

// What each door takes. A save is never accepted as a GET: its key would travel in the address.
const READ_ACTIONS = ['getBootstrap', 'getTournament'];
const WRITE_ACTIONS = ['checkKey', 'updateGame', 'updateRelated', 'saveLayout', 'savePerson', 'saveEvent', 'savePlay'];
const BLEFF_ACTIONS = ['bleffCreate', 'bleffJoin', 'bleffState', 'bleffAct'];
const TABLE_ACTIONS = ['tableJoin', 'tableState', 'tableSet', 'tableAct'];

function doGet(e) {
  const action = String((e && e.parameter && e.parameter.action) || '');
  try {
    if (!action) return refusal(action, 'missing_action', 'Falta el parámetro action.');
    if (READ_ACTIONS.indexOf(action) === -1) return refusal(action, 'unsupported_action', 'Acción no soportada: ' + action + '.');
    return action === 'getTournament' ? getTournament() : getBootstrap();
  } catch (error) {
    return refusal(action, 'internal_error', DEBUG_MODE ? String(error && error.stack || error) : 'El backend falló al leer.');
  }
}

// The body is JSON sent as text: { action, payload, key }.
function doPost(e) {
  let action = '';
  try {
    let body;
    try {
      body = JSON.parse((e && e.postData && e.postData.contents) || '');
    } catch (error) {
      return refusal(action, 'invalid_json', 'El pedido no es JSON.');
    }
    if (!body || typeof body !== 'object') return refusal(action, 'invalid_json', 'El pedido no es JSON.');
    action = String(body.action || '');
    if (!action) return refusal(action, 'missing_action', 'Falta la acción.');
    // BLEFF has rules of its own about who may do what (apps-script/Bleff.gs), and never opens the spreadsheet.
    if (BLEFF_ACTIONS.indexOf(action) !== -1) return bleffRoute(action, body);
    // The table of MUNCHKIN's counter asks for no key and never opens the spreadsheet either (apps-script/Table.gs).
    if (TABLE_ACTIONS.indexOf(action) !== -1) return tableRoute(action, body);
    if (WRITE_ACTIONS.indexOf(action) === -1) return refusal(action, 'unsupported_action', 'Acción no soportada: ' + action + '.');

    const denied = keyProblem(body.key);
    if (denied) return jsonResponse(false, null, [denied], { action: action });
    if (action === 'checkKey') return jsonResponse(true, { accepted: true }, [], { action: action });

    const opened = openSpreadsheet();
    if (opened.issue) return jsonResponse(false, null, [opened.issue], { action: action });
    const payload = body.payload && typeof body.payload === 'object' ? body.payload : {};
    return withScriptLock(action, function () {
      const result = saveOf(action)(opened.spreadsheet, payload);
      return jsonResponse(result.issues.length === 0, result.issues.length === 0 ? result.data : null, result.issues, { action: action });
    });
  } catch (error) {
    return refusal(action, 'internal_error', DEBUG_MODE ? String(error && error.stack || error) : 'El backend falló al guardar.');
  }
}

// What does each save. Every one takes the spreadsheet and the payload, and answers { issues, data }.
function saveOf(action) {
  switch (action) {
    case 'updateGame': return updateGame;
    case 'updateRelated': return updateRelated;
    case 'savePerson': return savePerson;
    case 'saveEvent': return saveEvent;
    case 'savePlay': return savePlay;
    default: return saveLayout;
  }
}

// null when the key lets the request save. Without a key in the script nothing is saved: it never means "open".
function keyProblem(key) {
  const expected = String(PropertiesService.getScriptProperties().getProperty(WRITE_KEY_PROPERTY) || '');
  if (expected === '') return createIssue('error', 'writes_closed', 'El script no tiene clave (WRITE_KEY): no se puede guardar.');
  if (typeof key !== 'string' || key !== expected) return createIssue('error', 'unauthorized', 'La clave no es correcta.');
  return null;
}

// One save at a time: a second one waits its turn, and gives up as "busy" if the first takes too long.
function withScriptLock(action, work) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_WAIT_MS)) return refusal(action, 'busy', 'Hay otro guardado en curso. Probá de nuevo.');
  try {
    return work();
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}

// Run once from the editor: Google asks permission to open the spreadsheet.
function authorize() {
  const opened = openSpreadsheet();
  const message = opened.issue ? opened.issue.message : opened.spreadsheet.getName();
  console.log(opened.issue ? 'No se pudo abrir la planilla: ' + message : 'Listo. La planilla es «' + message + '».');
  return message;
}
