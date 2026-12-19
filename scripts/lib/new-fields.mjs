// Adding fields to the collection: a row in Fields and a column at the end of Games for each, with its value for the
// games that have one. It only ever adds: no cell that exists is changed. Values go through the backend's own rules.
//
// The file (kept in .data/, never in git, because it carries values of the games):
//   {
//     "fields": [{ "id": "boxLong", "label": "Box: long side (mm)", "labelEs": "Caja: lado largo (mm)", "type": "number",
//                  "group": "box", "min": 1, "step": 1, "help": "…" }],
//     "values": { "60": { "boxLong": 150 }, "102": { "boxLong": 295 } }          by game id
//   }
import { isDeepStrictEqual } from 'node:util';
import { loadBackend } from '../../tests/backend/harness.mjs';
import { LIST_SEPARATOR } from './tabs.mjs';

const TYPES = ['check', 'number', 'select', 'multi', 'text', 'link'];
const cell = value => (value === null || value === undefined ? '' : Array.isArray(value) ? value.join(LIST_SEPARATOR) : value);

/**
 * What adding the fields would write. `tabs` are the sheet's four tabs as they are.
 * Answers { summary, problems, blocks, textColumns, verify }: with problems, nothing must be written.
 * A block is { title, row, column, values }: cells to write from that row and column (both from 1).
 */
export function planNewFields(tabs, file) {
  const backend = loadBackend({ tabs });
  const read = backend.get('getBootstrap');
  if (!read.ok) return { summary: [], problems: read.errors.map(issue => `${issue.code}: ${issue.message}`), blocks: [], textColumns: [], verify: () => [] };
  const { fields, options, games } = read.data;
  const problems = [];
  const summary = [];
  const gamesHeader = tabs.Games[0].map(String);
  const fieldsHeader = tabs.Fields[0].map(String);

  const added = [];
  let order = Math.max(0, ...fields.map(field => field.order ?? 0));
  for (const given of file.fields ?? []) {
    const where = `field «${given?.id}»`;
    if (!given || typeof given.id !== 'string' || !/^[a-z][A-Za-z0-9]*$/.test(given.id)) { problems.push(`${where}: the id is letters and digits, starting in lower case.`); continue; }
    if (fields.some(field => field.id === given.id) || gamesHeader.includes(given.id) || added.some(field => field.id === given.id)) { problems.push(`${where}: it already exists.`); continue; }
    if (!TYPES.includes(given.type)) { problems.push(`${where}: the type is one of ${TYPES.join(', ')}.`); continue; }
    if (typeof given.label !== 'string' || given.label.trim() === '') { problems.push(`${where}: it needs a label.`); continue; }
    if (typeof given.group !== 'string' || given.group.trim() === '') { problems.push(`${where}: it needs a group.`); continue; }
    const optionSet = given.optionSet ?? (given.type === 'select' || given.type === 'multi' ? given.id : '');
    if ((given.type === 'select' || given.type === 'multi') && !options.some(option => option.set === optionSet)) { problems.push(`${where}: there is no list of options called «${optionSet}».`); continue; }
    order += 1;
    added.push({ id: given.id, label: given.label.trim(), labelEs: given.labelEs ?? '', type: given.type, group: given.group.trim(), order, optionSet, min: given.min ?? null, max: given.max ?? null, step: given.step ?? null, help: given.help ?? '', active: given.active ?? true });
  }

  // Every value through the same rules as a save from the app.
  const problemOf = backend.run('fieldValueProblem');
  const byId = new Map(games.map(game => [game.id, game]));
  const values = file.values && typeof file.values === 'object' ? file.values : {};
  let count = 0;
  for (const [idText, gameValues] of Object.entries(values)) {
    const game = byId.get(Number(idText));
    if (!game) { problems.push(`There is no game ${idText}.`); continue; }
    for (const [key, value] of Object.entries(gameValues ?? {})) {
      const field = added.find(candidate => candidate.id === key);
      if (!field) { problems.push(`Game ${idText}: «${key}» is not one of the new fields.`); continue; }
      const problem = problemOf(field, value, options);
      if (problem) problems.push(`Game ${idText} (${game.name}), ${key}: ${problem}.`);
      count += 1;
    }
  }

  for (const field of added) {
    const withValue = Object.values(values).filter(gameValues => gameValues && field.id in gameValues).length;
    summary.push(`New field ${field.id} (${field.type}, group ${field.group}): «${field.label}» — a value for ${withValue} of ${games.length} games`);
  }
  summary.push(`${added.length} rows after row ${tabs.Fields.length} of Fields, ${added.length} columns after column ${gamesHeader.length} of Games, ${count} values.`);

  // Fields: one row each, laid out by the tab's own header. Games: the new headers, and under each its column.
  const idColumn = gamesHeader.indexOf('id');
  const column = field => tabs.Games.slice(1).map(row => { const given = values[String(Number(row[idColumn]))]; return cell(given && field.id in given ? given[field.id] : ''); });
  const blocks = added.length === 0 ? [] : [
    { title: 'Fields', row: tabs.Fields.length + 1, column: 1, values: added.map(field => fieldsHeader.map(name => cell(name in field ? field[name] : ''))) },
    { title: 'Games', row: 1, column: gamesHeader.length + 1, values: [added.map(field => field.id), ...tabs.Games.slice(1).map((_, index) => added.map(field => column(field)[index]))] },
  ];
  // Text columns get the plain-text format, so Sheets never turns a value into something else.
  const textColumns = added.map((field, index) => ({ field, index })).filter(({ field }) => field.type !== 'number' && field.type !== 'check').map(({ index }) => ({ title: 'Games', column: gamesHeader.length + 1 + index }));

  /** After writing: the new fields read back as given, and everything that was there is as it was. */
  const verify = tabsAfter => {
    const again = loadBackend({ tabs: tabsAfter }).get('getBootstrap');
    if (!again.ok) return again.errors.map(issue => `${issue.code}: ${issue.message}`);
    const wrong = [];
    const newIds = added.map(field => field.id);
    if (!isDeepStrictEqual(again.data.fields.filter(field => !newIds.includes(field.id)), fields)) wrong.push('A field that was there changed.');
    for (const field of added) if (!isDeepStrictEqual(again.data.fields.find(candidate => candidate.id === field.id), field)) wrong.push(`Field ${field.id} does not read back the same.`);
    if (!isDeepStrictEqual(again.data.options, options) || !isDeepStrictEqual(again.data.related, read.data.related)) wrong.push('Options or related products changed.');
    for (const game of again.data.games) {
      const before = byId.get(game.id);
      const kept = Object.fromEntries(Object.entries(game.values).filter(([key]) => !newIds.includes(key)));
      if (!before || !isDeepStrictEqual({ ...game, values: kept }, before)) { wrong.push(`Game ${game.id} changed in something that was there.`); continue; }
      for (const field of added) {
        const given = values[String(game.id)]?.[field.id];
        const expected = given === undefined ? (field.type === 'check' ? false : field.type === 'multi' ? [] : field.type === 'number' || field.type === 'select' ? null : '') : given;
        if (!isDeepStrictEqual(game.values[field.id], expected)) wrong.push(`Game ${game.id}, ${field.id}: ${JSON.stringify(game.values[field.id])}, expected ${JSON.stringify(expected)}.`);
      }
    }
    if (again.data.games.length !== games.length) wrong.push('The number of games changed.');
    return wrong.slice(0, 12);
  };

  return { summary, problems, blocks, textColumns, verify };
}
