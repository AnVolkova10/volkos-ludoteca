// The answer every action gives: ok, data, errors and meta.

function jsonResponse(ok, data, errors, meta) {
  const safeErrors = Array.isArray(errors) ? errors : [];
  const output = {
    ok: ok,
    data: data,
    errors: safeErrors,
    meta: Object.assign({}, meta || {}, {
      timestamp: new Date().toISOString(),
      hasWarnings: safeErrors.some(function (issue) { return issue.severity === 'warning'; }),
    }),
  };

  return ContentService
    .createTextOutput(JSON.stringify(output))
    .setMimeType(ContentService.MimeType.JSON);
}

function createIssue(severity, code, message) {
  return { severity: severity, code: code, message: message };
}

function refusal(action, code, message) {
  return jsonResponse(false, null, [createIssue('error', code, message)], { action: action });
}
