import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NO_FILTERS, activeFilters, filterGames, fold, pickRandom, sortGames, weightOf } from '../src/domain/filters.ts';
import { complexitySteps, minutesLabel, nameFit, pageTitle, playersRange, safeLink } from '../src/domain/format.ts';

// «¿Qué jugamos?»: we are 5, we have 30 minutes, something light.

const game = (id, name, values = {}) => ({
  id, name, emoji: '🎲', addedAt: '', updatedAt: '', active: true, relatedChecked: true,
  values: { minPlayers: 2, maxPlayers: 4, minutes: 30, complexity: 2, gameType: ['Strategy'], playerMode: ['Competitive'], light: false, intense: false, score: null, replay: null, originalName: '', ...values },
});

const QUICK = game(1, 'rat-a-tat CAT', { maxPlayers: 6, minutes: 20, complexity: 1.5, light: true, gameType: ['Tactical'], score: 7, replay: 0 });
const PARTY = game(2, 'eL memoRioSo', { minPlayers: 3, maxPlayers: 20, minutes: 60, complexity: 1, gameType: ['Party', 'Trivia'], intense: true, score: 9, replay: 8 });
const HEAVY = game(3, 'LAS RUINAS PERDIDAS DE ARNAK', { minPlayers: 1, maxPlayers: 4, minutes: 120, complexity: 4, playerMode: ['Solo', 'Competitive'] });
const ENDLESS = game(4, 'LA CARTA MALDITA', { minPlayers: 2, maxPlayers: 50, minutes: 40000, complexity: 1, light: true, score: 4, replay: 3 });
const UNRATED = game(5, 'Nínive', { complexity: null, minutes: 25, originalName: 'Ninive' });
const ARCHIVED = { ...game(6, 'Gone'), active: false };
const ALL = [QUICK, PARTY, HEAVY, ENDLESS, UNRATED, ARCHIVED];

const names = (filters) => filterGames(ALL, { ...NO_FILTERS, ...filters }).map(item => item.name);

test('without filters: the whole collection, minus what was archived', () => {
  assert.deepEqual(names({}), ['rat-a-tat CAT', 'eL memoRioSo', 'LAS RUINAS PERDIDAS DE ARNAK', 'LA CARTA MALDITA', 'Nínive']);
});

test('search ignores accents and capitals, and also finds the original name', () => {
  assert.deepEqual(names({ query: 'MEMORIOSO' }), ['eL memoRioSo']);
  assert.deepEqual(names({ query: 'ninive' }), ['Nínive']);
  assert.deepEqual(names({ query: '  cat ' }), ['rat-a-tat CAT']);
  assert.equal(fold('¡EXTINCIÓN!'), '¡extincion!');
});

test('we are N: min ≤ N ≤ max, so a maximum of 50 never bends anything', () => {
  assert.deepEqual(names({ players: 5 }), ['rat-a-tat CAT', 'eL memoRioSo', 'LA CARTA MALDITA']);
  assert.deepEqual(names({ players: 1 }), ['LAS RUINAS PERDIDAS DE ARNAK']);
  assert.deepEqual(names({ players: 12 }), ['eL memoRioSo', 'LA CARTA MALDITA']);
});

test('time goes by steps: "up to 30" leaves out the 40.000 minutes, and "long" is where they live', () => {
  assert.deepEqual(names({ duration: 30 }), ['rat-a-tat CAT', 'Nínive']);
  assert.deepEqual(names({ duration: 120 }), ['rat-a-tat CAT', 'eL memoRioSo', 'LAS RUINAS PERDIDAS DE ARNAK', 'Nínive']);
  assert.deepEqual(names({ duration: 'long' }), ['LA CARTA MALDITA']);
});

test('complexity by bands; a game without it is not "easy", it is left out', () => {
  assert.deepEqual(names({ weight: 'easy' }), ['rat-a-tat CAT', 'eL memoRioSo', 'LA CARTA MALDITA']);
  assert.deepEqual(names({ weight: 'hard' }), ['LAS RUINAS PERDIDAS DE ARNAK']);
  assert.deepEqual([1.5, 2, 3, 3.5, null].map(weightOf), ['easy', 'medium', 'medium', 'hard', null]);
});

test('types and modes: any of the chosen ones', () => {
  assert.deepEqual(names({ types: ['Trivia', 'Tactical'] }), ['rat-a-tat CAT', 'eL memoRioSo']);
  assert.deepEqual(names({ modes: ['Solo'] }), ['LAS RUINAS PERDIDAS DE ARNAK']);
});

test('Light and Intenso: yes, no, or does not matter', () => {
  assert.deepEqual(names({ light: true }), ['rat-a-tat CAT', 'LA CARTA MALDITA']);
  assert.deepEqual(names({ intense: true }), ['eL memoRioSo']);
  assert.deepEqual(names({ light: false, intense: false }), ['LAS RUINAS PERDIDAS DE ARNAK', 'Nínive']);
});

test('filters combine: we are 5, we have 30 minutes, something light', () => {
  assert.deepEqual(names({ players: 5, duration: 30, light: true }), ['rat-a-tat CAT']);
  assert.equal(activeFilters({ ...NO_FILTERS, players: 5, duration: 30, light: true, query: 'cat' }), 3);
});

test('sorting: by number by default; without a score goes last, and 0 is a score', () => {
  const active = ALL.filter(item => item.active);
  assert.deepEqual(sortGames(active, 'number').map(item => item.id), [1, 2, 3, 4, 5]);
  assert.deepEqual(sortGames(active, 'score').map(item => item.id), [2, 1, 4, 3, 5]);
  assert.deepEqual(sortGames(active, 'replay').map(item => item.id), [2, 4, 1, 3, 5], 'Replay 0 comes before no Replay');
  assert.deepEqual(sortGames(active, 'minutes').map(item => item.id), [1, 5, 2, 3, 4]);
  assert.deepEqual(sortGames(active, 'name').map(item => item.name)[0], 'eL memoRioSo');
});

test('a random pick comes from what was left, and nothing from nothing', () => {
  assert.equal(pickRandom([QUICK, PARTY], () => 0.99), PARTY);
  assert.equal(pickRandom([], () => 0.5), null);
});

test('how values read: ranges, big numbers whole, halves of complexity, and only real links', () => {
  assert.equal(playersRange(ENDLESS), '2–50');
  assert.equal(playersRange(game(9, 'Solo', { minPlayers: 1, maxPlayers: 1 })), '1');
  assert.equal(minutesLabel(ENDLESS, 'es'), '40.000′');
  assert.equal(minutesLabel(ENDLESS, 'en'), '40,000′');
  assert.deepEqual(complexitySteps(2.5), ['full', 'full', 'half', 'empty', 'empty']);
  assert.deepEqual(complexitySteps(null), ['empty', 'empty', 'empty', 'empty', 'empty']);
  assert.equal(safeLink('https://example.com/a.pdf'), 'https://example.com/a.pdf');
  assert.equal(safeLink('-'), '');
  assert.equal(safeLink('javascript:alert(1)'), '');
  assert.equal(pageTitle('CATAN'), "CATAN · Volko's Ludoteca");
});

test('a long word shrinks the name a little, never below its floor; a short name stays as it is', () => {
  assert.equal(nameFit('CATAN', 8), 1);
  assert.equal(nameFit('MONOPOLY: LIBRE ESTACIONAMIENTO', 11.5), 0.77);
  assert.equal(nameFit('MONOPOLY: LIBRE ESTACIONAMIENTO', 8), 0.74);
});

test('what was archived is a list of its own: the search narrows it, the other filters do not', async () => {
  const { archivedGames } = await import('../src/domain/filters.ts');
  assert.deepEqual(archivedGames(ALL, '').map(item => item.name), ['Gone']);
  assert.deepEqual(archivedGames(ALL, 'go').map(item => item.name), ['Gone']);
  assert.deepEqual(archivedGames(ALL, 'cat'), []);
});
