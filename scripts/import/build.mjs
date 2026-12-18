// Builds the app's first collection from the Notion export, without touching it. Pure: it gets the parsed files and
// returns the seed, so the tests run it on a small made-up export.
//
//   buildSeed({ games, fields }, corrections)  ->  { seed, notes }
//   checkSeed(seed, { games }, corrections, expected)  ->  the controls that failed (empty when all is well)
import { FIELDS, GROUPS, NONE, NO_COMPANION, NOT_FIELDS, OWNER_DEFAULT, PIRATE, PUBLISHER_LISTS, RELATED_CATEGORY, RELATED_STATUS } from './schema.mjs';

// The separator of a list inside one cell of the sheet. No option may contain it.
export const LIST_SEPARATOR_CHAR = '|';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const bare = emoji => emoji.replaceAll('️', '');

export function buildSeed(exported, corrections) {
  const notes = [];
  const rename = new Map((corrections.publisherSpellings ?? []).map(({ from, to }) => [from, to]));
  const spelled = name => rename.get(name) ?? name;
  const exportField = new Map(exported.fields.campos.map(field => [field.nombre, field]));

  const known = new Set([...FIELDS.map(field => field.notion).filter(Boolean), ...NOT_FIELDS]);
  for (const name of exportField.keys()) if (!known.has(name)) throw new Error(`The export has a column the importer does not know: «${name}»`);

  const fields = FIELDS.map((field, index) => {
    if (field.notion && !exportField.has(field.notion)) throw new Error(`The export lacks the column «${field.notion}»`);
    return {
      id: field.id,
      label: field.label,
      labelEs: field.labelEs,
      type: field.type,
      group: field.group,
      order: index + 1,
      optionSet: field.type === 'select' || field.type === 'multi' ? field.optionSet ?? field.id : '',
      min: field.min ?? null,
      max: field.max ?? null,
      step: field.step ?? null,
      help: field.help ?? exportField.get(field.notion)?.nota ?? '',
      active: true,
    };
  });
  if (fields.some(field => !GROUPS.includes(field.group))) throw new Error('A field has a group the ficha does not know.');

  const games = exported.games.map(game => {
    const values = {};
    for (const field of FIELDS) values[field.id] = readValue(field, game, spelled, notes);
    return {
      id: game.numero,
      name: game.nombre,
      emoji: game.emoji,
      addedAt: game.agregado_a_notion ?? '',
      updatedAt: game.ultima_edicion_notion ?? '',
      active: true,
      relatedChecked: game.relacionados_investigado === true,
      values,
    };
  });

  const statusLabel = new Map(RELATED_STATUS.map(status => [status.estado, status.label]));
  const related = [];
  for (const game of exported.games) {
    game.relacionados.forEach((item, index) => {
      if (!statusLabel.has(item.estado)) throw new Error(`Unknown state «${item.estado}» in a related product of ${game.nombre}`);
      related.push({
        id: related.length + 1,
        gameId: game.numero,
        category: item.categoria,
        name: item.nombre,
        year: item.anio ?? null,
        status: statusLabel.get(item.estado),
        note: item.nota ?? '',
        link: item.link ?? '',
        order: index + 1,
      });
    });
  }

  const applied = [];
  // `notion` is what Ángela edited in Notion after the export; her corrections go on top of that.
  for (const group of ['notion', 'decided', 'defaults']) {
    for (const correction of corrections[group] ?? []) {
      applyCorrection(correction, games, related);
      applied.push({ ...correction, group });
    }
  }

  const options = buildOptions(exported, fields, games, spelled);
  return { seed: { fields, options, games, related }, notes, applied };
}

function readValue(field, game, spelled, notes) {
  if (field.id === 'owner') return OWNER_DEFAULT;
  if (field.id === 'companionAppName') {
    const name = game.companion_app_nombre ?? '';
    // Notion escaped the underscores of a bare link and the export took that for a name.
    if (name && name.replaceAll('\\', '') === game.propiedades['Companion App']) {
      notes.push(`${game.nombre}: the companion app "name" was its own link; dropped.`);
      return '';
    }
    return name;
  }
  if (!field.notion) return field.type === 'multi' ? [] : field.type === 'check' ? false : field.type === 'text' || field.type === 'link' ? '' : null;

  const raw = game.propiedades[field.notion];
  const publisher = field.optionSet === 'publisher';
  switch (field.type) {
    case 'check': return raw === true;
    case 'number': return typeof raw === 'number' ? raw : null;
    case 'multi': return (raw ?? []).map(value => (publisher ? spelled(value) : value));
    case 'select': return raw == null || raw === '' ? null : publisher ? spelled(raw) : raw;
    case 'link': return raw == null ? '' : field.id === 'companionApp' && raw === NO_COMPANION ? NONE : raw;
    default: return raw ?? '';
  }
}

function applyCorrection(correction, games, related) {
  const game = games.find(candidate => candidate.id === correction.game);
  if (!game) throw new Error(`Correction for game ${correction.game}: no such game.`);
  const where = `Correction for game ${correction.game} (${game.name}), ${correction.related ? `«${correction.related}», ` : ''}${correction.field}`;

  let target;
  let key = correction.field;
  if (correction.related) {
    const matches = related.filter(item => item.gameId === game.id && item.name === correction.related);
    if (matches.length !== 1) throw new Error(`${where}: found ${matches.length} related products with that name.`);
    target = matches[0];
  } else if (key === 'name' || key === 'emoji') {
    target = game;
  } else {
    target = game.values;
  }
  if (!(key in target)) throw new Error(`${where}: no such field.`);

  const current = target[key];
  const expected = 'fromPrefix' in correction
    ? typeof current === 'string' && current.startsWith(correction.fromPrefix)
    : same(current, correction.from);
  if (!expected) throw new Error(`${where}: expected ${JSON.stringify(correction.from ?? correction.fromPrefix)} and found ${JSON.stringify(current)}. The export changed; review this correction.`);
  target[key] = correction.to;
}

function buildOptions(exported, fields, games, spelled) {
  const exportField = new Map(exported.fields.campos.map(field => [field.nombre, field]));
  const options = [];
  const add = (set, list) => list.forEach((option, index) => options.push({
    set,
    label: option.label,
    labelEs: option.labelEs ?? '',
    color: option.color ?? 'default',
    order: index + 1,
    none: option.label === NONE,
    active: true,
  }));

  for (const field of FIELDS) {
    if (field.type !== 'select' && field.type !== 'multi') continue;
    if (field.optionSet === 'publisher' || !field.notion) continue;
    add(field.id, (exportField.get(field.notion).opciones ?? []).map(option => ({ label: option.nombre, color: option.color })));
  }
  add('owner', [{ label: OWNER_DEFAULT }]);
  add('publisher', publisherCatalog(exportField, games, spelled));
  const stateColor = new Map(exported.fields.estados_de_relacionados.map(state => [state.estado, state.color]));
  add('relatedStatus', RELATED_STATUS.map(status => ({ label: status.label, labelEs: status.labelEs, color: stateColor.get(status.estado) })));
  add('relatedCategory', RELATED_CATEGORY);
  return options;
}

// One list for the three publisher fields. Every option of Original and Local stays; of Edition, only the ones a game
// uses (that column also kept publishers of earlier editions). One spelling and one colour per publisher: the colour
// of the spelling that stays, from Original first, then Local, then Edition.
function publisherCatalog(exportField, games, spelled) {
  const used = new Set(games.flatMap(game => ['originalPublisher', 'editionPublisher', 'localPublisher'].flatMap(id => [].concat(game.values[id] ?? []))));
  const candidates = new Map();
  PUBLISHER_LISTS.forEach((listName, listRank) => {
    for (const option of exportField.get(listName)?.opciones ?? []) {
      const label = spelled(option.nombre);
      if (listName === 'Edition Publisher' && !used.has(label)) continue;
      const rank = (label === option.nombre ? 0 : 10) + listRank;
      const current = candidates.get(label);
      if (!current || rank < current.rank) candidates.set(label, { label, color: option.color, rank });
    }
  });
  const first = label => (label === NONE ? 0 : label === PIRATE ? 1 : 2);
  return [...candidates.values()]
    .sort((a, b) => first(a.label) - first(b.label) || a.label.localeCompare(b.label, 'es', { sensitivity: 'base' }))
    .map(({ label, color }) => ({ label, color }));
}

// The controls of docs/IMPORTACION.md. `expected` holds the counts of this export.
export function checkSeed(seed, exported, corrections, expected = {}) {
  const failures = [];
  const expect = (ok, message) => { if (!ok) failures.push(message); };
  const { fields, options, games, related } = seed;
  const count = test => games.filter(test).length;

  if (expected.games != null) expect(games.length === expected.games, `Games: ${games.length}, expected ${expected.games}.`);
  expect(games.every((game, index) => game.id === index + 1), 'Game ids are not 1..N without gaps, in order.');
  if (expected.related != null) expect(related.length === expected.related, `Related products: ${related.length}, expected ${expected.related}.`);
  if (expected.withoutScore != null) expect(count(game => game.values.score === null) === expected.withoutScore, `Games without Score: ${count(game => game.values.score === null)}, expected ${expected.withoutScore}.`);
  if (expected.withoutReplay != null) expect(count(game => game.values.replay === null) === expected.withoutReplay, `Games without Replay: ${count(game => game.values.replay === null)}, expected ${expected.withoutReplay}.`);
  if (expected.replayZero != null) expect(count(game => game.values.replay === 0) === expected.replayZero, `Games with Replay 0: ${count(game => game.values.replay === 0)}, expected ${expected.replayZero}.`);

  const renamed = new Set([...(corrections.decided ?? []), ...(corrections.defaults ?? [])].filter(item => item.field === 'name' && !item.related).map(item => item.game));
  for (const source of exported.games) {
    const game = games.find(candidate => candidate.id === source.numero);
    if (!game) { failures.push(`Game ${source.numero} (${source.nombre}) is missing.`); continue; }
    if (!renamed.has(game.id)) expect(game.name === source.nombre, `Game ${game.id}: the name changed, «${source.nombre}» became «${game.name}».`);
  }

  const labels = new Map();
  for (const option of options) {
    if (!labels.has(option.set)) labels.set(option.set, new Set());
    expect(!labels.get(option.set).has(option.label), `Option «${option.label}» is twice in ${option.set}.`);
    labels.get(option.set).add(option.label);
    expect(!option.label.includes(LIST_SEPARATOR_CHAR), `Option «${option.label}» of ${option.set} contains the list separator.`);
  }
  const exists = (set, value) => labels.get(set)?.has(value);
  for (const field of fields) {
    if (!field.optionSet) continue;
    for (const game of games) {
      for (const value of [].concat(game.values[field.id] ?? [])) {
        expect(exists(field.optionSet, value), `Game ${game.id} (${game.name}), ${field.label}: «${value}» is not an option.`);
      }
    }
  }
  const gameIds = new Set(games.map(game => game.id));
  for (const item of related) {
    expect(gameIds.has(item.gameId), `Related «${item.name}» points to game ${item.gameId}, which does not exist.`);
    expect(exists('relatedCategory', item.category), `Related «${item.name}»: «${item.category}» is not a category.`);
    expect(exists('relatedStatus', item.status), `Related «${item.name}»: «${item.status}» is not a state.`);
  }

  const byEmoji = new Map();
  for (const game of games) byEmoji.set(bare(game.emoji), [...(byEmoji.get(bare(game.emoji)) ?? []), game.name]);
  for (const [emoji, names] of byEmoji) expect(names.length === 1, `Emoji ${emoji} is repeated: ${names.join(', ')}.`);
  for (const game of games) expect(game.values.extras.length > 0, `Game ${game.id} (${game.name}) has Extras empty.`);
  // Complexity goes by halves (Ángela, 14/12/2026).
  for (const game of games) {
    const complexity = game.values.complexity;
    expect(complexity === null || Number.isInteger(complexity * 2), `Game ${game.id} (${game.name}): Complexity ${complexity} is not a half.`);
  }

  return failures;
}

export function summarize(seed) {
  const { fields, options, games, related } = seed;
  const sets = {};
  for (const option of options) sets[option.set] = (sets[option.set] ?? 0) + 1;
  return {
    games: games.length,
    related: related.length,
    fields: fields.length,
    options: options.length,
    optionsBySet: sets,
    withoutScore: games.filter(game => game.values.score === null).length,
    withoutReplay: games.filter(game => game.values.replay === null).length,
    replayZero: games.filter(game => game.values.replay === 0).length,
    withoutBestPlayers: games.filter(game => game.values.bestPlayers === null).length,
    withoutComplexity: games.filter(game => game.values.complexity === null).length,
    withoutManual: games.filter(game => game.values.manual === '').map(game => game.name),
    withoutYear: games.filter(game => game.values.year === null).map(game => game.name),
  };
}
