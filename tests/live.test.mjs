import assert from 'node:assert/strict';
import { test } from 'node:test';
import { again, unanswered } from '../src/live/again.ts';

// What the mini apps played on several phones share (src/live). The pace of the asking is in bleff-pace.test.mjs.

const noAnswer = code => ({ ok: false, errors: [{ code }] });
const answers = list => {
  let calls = 0;
  return { ask: async () => list[Math.min(calls++, list.length - 1)], calls: () => calls };
};

test('a request with no answer is sent again until one comes', async () => {
  const backend = answers([noAnswer('request_timeout'), noAnswer('busy'), { ok: true, errors: [] }]);
  const response = await again(backend.ask);
  assert.equal(response.ok, true);
  assert.equal(backend.calls(), 3);
});

test('a refusal is an answer: it is not sent again', async () => {
  const backend = answers([noAnswer('table_full'), { ok: true, errors: [] }]);
  const response = await again(backend.ask);
  assert.equal(response.errors[0].code, 'table_full');
  assert.equal(backend.calls(), 1);
});

test('after three tries with no answer it gives up, and says what the last one was', async () => {
  const backend = answers([noAnswer('network_error'), noAnswer('network_error'), noAnswer('request_timeout'), { ok: true, errors: [] }]);
  const response = await again(backend.ask);
  assert.equal(response.errors[0].code, 'request_timeout');
  assert.equal(backend.calls(), 3);
});

test('no signal, a timeout and a busy backend are no answer; anything the backend says is one', () => {
  for (const code of ['network_error', 'request_timeout', 'http_error', 'invalid_json', 'invalid_response', 'busy', 'internal_error']) assert.equal(unanswered(noAnswer(code)), true, code);
  for (const code of ['bleff_started', 'table_full', 'unauthorized', 'unsupported_action']) assert.equal(unanswered(noAnswer(code)), false, code);
  assert.equal(unanswered({ ok: true, errors: [] }), false);
});
