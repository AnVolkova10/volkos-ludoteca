import assert from 'node:assert/strict';
import { test } from 'node:test';
import { browserLang } from '../src/domain/lang.ts';

test('the app speaks the first of the browser\'s languages that it knows, and Spanish when it knows none', () => {
  assert.equal(browserLang(['es-AR', 'en']), 'es');
  assert.equal(browserLang(['en-US', 'es']), 'en');
  assert.equal(browserLang(['pt-BR', 'en-GB', 'es']), 'en');
  assert.equal(browserLang(['fr', 'ES-419']), 'es');
  assert.equal(browserLang(['pt-BR']), 'es');
  assert.equal(browserLang([]), 'es');
});
