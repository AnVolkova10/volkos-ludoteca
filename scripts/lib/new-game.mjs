// Adding a game to the collection: one row in Games, its related products and the options it brings.
// It only ever adds: no row that exists is changed. The values are checked with the backend's own rules
// (apps-script/Write.gs), and what was written is read back with the backend's own reader.
//
// The file that describes a game (see AGENTS.md):
//   {
//     "name": "CASCADIA", "emoji": "🦌", "relatedChecked": true,
//     "values": { "minPlayers": 1, "maxPlayers": 4, "gameType": ["Strategy"], ... },      one key per field id
//     "related": [{ "category": "Expansions", "name": "…", "year": 2022, "status": "Neutral", "note": "", "link": "" }],
//     "newOptions": [{ "set": "extras", "label": "Tokens x20", "labelEs": "", "color": "green" }]
//   }
import { isDeepStrictEqual } from 'node:util';
import { loadBackend } from '../../tests/backend/harness.mjs';
import { LIST_SEPARATOR } from './tabs.mjs';

/** The throwaway row the release checks save on (scripts/release-backend.mjs). It is never a game. */
export const CHECK_ID = 999999;
const COLORS = ['default', 'gray', 'brown', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'red'];
const cell = value => (value === null || value === undefined ? '' : Array.isArray(value) ? value.join(LIST_SEPARATOR) : value);

/**
 * What adding the game would write. `tabs` are the sheet's four tabs as they are.
 * Answers { id, name, summary, problems, blocks, verify }: with problems, nothing must be written.
 */
export function planNewGame(tabs, game, now = new Date()) {
  const backend = loadBackend({ tabs });
  const read = backend.get('getBootstrap');
  if (!read.ok) return { id: null, name: '', summary: [], problems: read.errors.map(issue => `${issue.code}: ${issue.message}`), blocks: [], verify: () => [] };
  const { fields, options, games, related } = read.data;
  const problems = [];
  const summary = [];

  // The options the game brings go in first, so its values are checked against them too.
  const newOptions = [];
  for (const option of game.newOptions ?? []) {
    const where = `new option «${option?.label}» in ${option?.set}`;
    if (!option || typeof option.set !== 'string' || typeof option.label !== 'string' || option.label.trim() === '') { problems.push(`${where}: it needs a set and a label.`); continue; }
    if (!options.some(existing => existing.set === option.set)) { problems.push(`${where}: there is no list of options called «${option.set}».`); continue; }
    if (option.label.includes('|')) { problems.push(`${where}: a label cannot contain «|».`); continue; }
    if ([...options, ...newOptions].some(existing => existing.set === option.set && existing.label === option.label)) { problems.push(`${where}: it already exists.`); continue; }
    if (option.color !== undefined && !COLORS.includes(option.color)) { problems.push(`${where}: the colour must be one of ${COLORS.join(', ')}.`); continue; }
    const order = Math.max(0, ...[...options, ...newOptions].filter(existing => existing.set === option.set).map(existing => existing.order ?? 0)) + 1;
    newOptions.push({ set: option.set, label: option.label.trim(), labelEs: option.labelEs ?? '', color: option.color ?? 'default', order, none: false, active: true });
  }
  const allOptions = [...options, ...newOptions];

  const name = typeof game.name === 'string' ? game.name.trim() : '';
  const emoji = typeof game.emoji === 'string' ? game.emoji.trim() : '';
  if (!name) problems.push('The game needs a name.');
  if (!emoji) problems.push('The game needs an emoji.');
  if (name && games.some(existing => existing.name === name)) problems.push(`There is already a game called «${name}».`);
  const sameEmoji = games.find(existing => existing.emoji === emoji);
  if (emoji && sameEmoji) problems.push(`The emoji ${emoji} is already the one of «${sameEmoji.name}»: no two games share one.`);
  if (game.relatedChecked !== undefined && typeof game.relatedChecked !== 'boolean') problems.push('relatedChecked is true or false.');

  // The same rules a save from the app goes through.
  const problemOf = backend.run('fieldValueProblem');
  const values = game.values && typeof game.values === 'object' ? { ...game.values } : {};
  // A game is Ángela's unless the file says otherwise: the first option of the owners' list.
  const ownerField = fields.find(field => field.id === 'owner');
  const defaultOwner = ownerField ? allOptions.filter(option => option.set === ownerField.optionSet).sort((a, b) => a.order - b.order)[0]?.label : undefined;
  if (defaultOwner && values.owner === undefined) values.owner = defaultOwner;
  for (const key of Object.keys(values)) {
    const field = fields.find(candidate => candidate.id === key);
    if (!field) { problems.push(`«${key}» is not a field. The fields are: ${fields.map(candidate => candidate.id).join(', ')}.`); continue; }
    const problem = problemOf(field, values[key], allOptions);
    if (problem) problems.push(`${key}: ${problem}.`);
  }
  const empty = fields.filter(field => !(field.id in values)).map(field => field.id);

  if (games.some(existing => existing.id === CHECK_ID)) problems.push(`Row ${CHECK_ID} is in Games: a backend check did not finish. Remove that row before adding a game.`);
  // A number is never used twice, also after a game is archived.
  const id = Math.max(0, ...games.filter(existing => existing.id !== CHECK_ID).map(existing => existing.id)) + 1;
  const stamp = now.toISOString();
  const row = { id, name, emoji, addedAt: stamp.slice(0, 10), updatedAt: stamp, active: true, relatedChecked: game.relatedChecked ?? (game.related ?? []).length > 0 };

  const relatedRows = [];
  const optionLabels = set => allOptions.filter(option => option.set === set).map(option => option.label);
  (game.related ?? []).forEach((item, index) => {
    const where = `related ${index + 1} («${item?.name ?? ''}»)`;
    if (!item || typeof item.name !== 'string' || item.name.trim() === '') { problems.push(`${where}: it needs a name.`); return; }
    if (!optionLabels('relatedCategory').includes(item.category)) problems.push(`${where}: the category must be one of ${optionLabels('relatedCategory').join(', ')}.`);
    if (!optionLabels('relatedStatus').includes(item.status)) problems.push(`${where}: the status must be one of ${optionLabels('relatedStatus').join(', ')}.`);
    if (item.year !== null && item.year !== undefined && !Number.isInteger(item.year)) problems.push(`${where}: the year is a whole number, or null.`);
    if (item.link && !/^https?:\/\/\S+$/.test(item.link)) problems.push(`${where}: the link must start with http.`);
    relatedRows.push({ id: Math.max(0, ...related.map(existing => existing.id)) + 1 + index, gameId: id, category: item.category, name: item.name.trim(), year: item.year ?? null, status: item.status, note: item.note ?? '', link: item.link ?? '', order: index + 1 });
  });
  if (row.relatedChecked === false && relatedRows.length > 0) problems.push('relatedChecked is false, but the game brings related products.');

  summary.push(`Game ${id}: ${emoji} ${name}`);
  for (const field of fields) if (field.id in values) summary.push(`  ${field.id}: ${JSON.stringify(values[field.id])}`);
  if (empty.length > 0) summary.push(`  left empty: ${empty.join(', ')}`);
  summary.push(`  related products: ${relatedRows.length}${relatedRows.length === 0 ? (row.relatedChecked ? ' (looked for: there are none)' : ' (not looked up yet)') : ''}`);
  for (const item of relatedRows) summary.push(`    ${item.category}: ${item.name}${item.year ? ` (${item.year})` : ''} — ${item.status}`);
  for (const option of newOptions) summary.push(`  new option in ${option.set}: «${option.label}» (${option.color})`);

  // Each row is laid out by the tab's own header, wherever its columns are.
  const header = title => tabs[title][0].map(String);
  const lay = (title, item) => header(title).map(column => cell(column in item ? item[column] : ''));
  const after = title => tabs[title].length + 1;
  const blocks = [
    { title: 'Games', row: after('Games'), values: [lay('Games', { ...row, ...values })] },
    ...(relatedRows.length > 0 ? [{ title: 'Related', row: after('Related'), values: relatedRows.map(item => lay('Related', item)) }] : []),
    ...(newOptions.length > 0 ? [{ title: 'Options', row: after('Options'), values: newOptions.map(option => lay('Options', option)) }] : []),
  ];

  /** After writing: the sheet, read again by the backend, must hold the game as it was given and everything else as it was. */
  const verify = tabsAfter => {
    const again = loadBackend({ tabs: tabsAfter }).get('getBootstrap');
    if (!again.ok) return again.errors.map(issue => `${issue.code}: ${issue.message}`);
    const wrong = again.errors.map(issue => `${issue.code}: ${issue.message}`).filter(text => !read.errors.some(issue => text === `${issue.code}: ${issue.message}`));
    const found = again.data.games.find(existing => existing.id === id);
    if (!found) return [...wrong, `Game ${id} is not in the sheet.`];
    for (const key of Object.keys(row)) if (found[key] !== row[key]) wrong.push(`${key}: ${JSON.stringify(found[key])}, expected ${JSON.stringify(row[key])}.`);
    for (const key of Object.keys(values)) {
      const expected = typeof values[key] === 'string' ? values[key].trim() : values[key];
      if (!isDeepStrictEqual(found.values[key], expected)) wrong.push(`${key}: ${JSON.stringify(found.values[key])}, expected ${JSON.stringify(expected)}.`);
    }
    for (const item of relatedRows) if (!isDeepStrictEqual(again.data.related.find(existing => existing.id === item.id), item)) wrong.push(`Related «${item.name}» does not read back the same.`);
    for (const option of newOptions) if (!isDeepStrictEqual(again.data.options.find(existing => existing.set === option.set && existing.label === option.label), option)) wrong.push(`Option «${option.label}» does not read back the same.`);
    if (!isDeepStrictEqual(again.data.games.filter(existing => existing.id !== id), games)) wrong.push('Another game changed.');
    if (again.data.related.length !== related.length + relatedRows.length) wrong.push('The number of related products is not the expected one.');
    return wrong;
  };

  return { id, name, summary, problems, blocks, verify };
}
