import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NOT_LOADED, NO_FILTERS, activeFilters, askable, asks, choicesOf, filterGames, fits, fold, pickRandom, sortGames, weightOf } from '../src/domain/filters.ts';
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
  assert.equal(pageTitle('CATAN'), "CATAN · Volkoteca");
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

// ---- «Más filtros»: any other field of the collection ----------------------------------------------------------

const shelf = [
  { id: 1, name: 'Uno', emoji: '🎲', addedAt: '', updatedAt: '', active: true, relatedChecked: true, values: { heldBy: 'Aldi', theme: ['Animals', 'Nature'], age: '10+', score: 9, year: 2019, eGame: true, manual: 'https://example.test/rules', designer: 'Ana', spielDesJahres: '-' } },
  { id: 2, name: 'Dos', emoji: '🎲', addedAt: '', updatedAt: '', active: true, relatedChecked: true, values: { heldBy: 'Aldi', theme: ['Space'], age: '8+', score: 6, year: 2023, eGame: false, manual: '-', designer: 'Ana' } },
  { id: 3, name: 'Tres', emoji: '🎲', addedAt: '', updatedAt: '', active: true, relatedChecked: true, values: { heldBy: '', theme: [], score: null, designer: 'Beto', spielDesJahres: '🏆 Spiel des Jahres' } },
  { id: 4, name: 'Archivado', emoji: '🎲', addedAt: '', updatedAt: '', active: false, relatedChecked: true, values: { heldBy: 'Aldi', theme: ['Space'] } },
];
const asked = more => filterGames(shelf, { ...NO_FILTERS, more }).map(item => item.name);
const field = (id, type, optionSet = '') => ({ id, label: id, labelEs: '', type, group: '', order: 0, optionSet, min: null, max: null, step: null, help: '', active: true });

test('any field of the collection can be asked about: who has the game, its options, a yes or no, a number, a link', () => {
  assert.deepEqual(asked({ heldBy: { type: 'text', any: ['Aldi'] } }), ['Uno', 'Dos'], 'what Aldi has');
  assert.deepEqual(asked({ heldBy: { type: 'text', any: [NOT_LOADED] } }), ['Tres'], 'what is at home');
  assert.deepEqual(asked({ theme: { type: 'multi', any: ['Space', 'Nature'] } }), ['Uno', 'Dos'], 'any of the themes chosen');
  assert.deepEqual(asked({ theme: { type: 'multi', any: [NOT_LOADED] } }), ['Tres'], 'no theme loaded');
  assert.deepEqual(asked({ age: { type: 'select', any: ['10+'] } }), ['Uno']);
  assert.deepEqual(asked({ spielDesJahres: { type: 'select', any: ['-'] } }), ['Uno'], '«looked for, none» is not «not loaded»');
  assert.deepEqual(asked({ spielDesJahres: { type: 'select', any: [NOT_LOADED] } }), ['Dos']);
  assert.deepEqual(asked({ eGame: { type: 'check', flag: false } }), ['Dos', 'Tres']);
  assert.deepEqual(asked({ manual: { type: 'link', flag: true } }), ['Uno'], 'a dash is not a link');
  assert.deepEqual(asked({ manual: { type: 'link', flag: false } }), ['Dos', 'Tres']);
  assert.deepEqual(asked({ score: { type: 'number', min: 7 } }), ['Uno'], 'a game without the number is left out');
  assert.deepEqual(asked({ year: { type: 'number', min: 2020, max: 2023 } }), ['Dos']);
  // Fields combine with each other and with the filters above.
  assert.deepEqual(asked({ heldBy: { type: 'text', any: ['Aldi'] }, designer: { type: 'text', any: ['Ana'] }, score: { type: 'number', max: 6 } }), ['Dos']);
  assert.deepEqual(filterGames(shelf, { ...NO_FILTERS, query: 'uno', more: { heldBy: { type: 'text', any: ['Aldi'] } } }).map(item => item.name), ['Uno']);
  // A pick that asks for nothing filters nothing, and is not counted as a filter.
  assert.deepEqual(asked({ heldBy: { type: 'text', any: [] }, score: { type: 'number', min: null, max: null } }), ['Uno', 'Dos', 'Tres']);
  assert.equal(asks({ type: 'text', any: [] }), false);
  assert.equal(fits(shelf[0], 'heldBy', { type: 'text' }), true);
  assert.equal(activeFilters({ ...NO_FILTERS, light: true, more: { heldBy: { type: 'text', any: ['Aldi'] }, score: { type: 'number' } } }), 2);
});

test('what a field offers comes from the collection, with how many games have each choice', () => {
  // A text: what is written in the games that are on the shelf, the most frequent first; then «not loaded».
  assert.deepEqual(choicesOf(shelf, field('heldBy', 'text'), []).map(choice => [choice.value, choice.count]), [['Aldi', 2], [NOT_LOADED, 1]]);
  assert.deepEqual(choicesOf(shelf, field('designer', 'text'), []).map(choice => [choice.value, choice.count]), [['Ana', 2], ['Beto', 1]]);
  // Options: in their own order, also the ones no game has (the panel leaves those out), and «not loaded» last.
  const themes = ['Nature', 'Animals', 'Space', 'War'].map((label, order) => ({ set: 'theme', label, labelEs: '', color: 'green', order, none: false, active: true }));
  assert.deepEqual(choicesOf(shelf, field('theme', 'multi', 'theme'), themes).map(choice => [choice.value, choice.count]), [['Nature', 1], ['Animals', 1], ['Space', 1], ['War', 0], [NOT_LOADED, 1]]);
  // What the panel already asks above, and the measures of the box, are not offered again.
  assert.deepEqual(askable([field('minutes', 'number'), field('heldBy', 'text'), field('boxLong', 'number'), field('theme', 'multi'), { ...field('win', 'multi'), active: false }]).map(one => one.id), ['heldBy', 'theme']);
});
