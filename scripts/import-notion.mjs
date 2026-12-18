// Builds the first collection from the Notion export and leaves it in .data/seed.json, which git ignores.
//
//   npm run import                      reads ../Notion/export-boardgames (or NOTION_EXPORT_DIR)
//   npm run import -- --from <folder>   reads another copy of the export
//   npm run import -- --check           runs the controls and writes nothing
//
// The export is only read. On top of it go, in this order:
//   scripts/import/notion-updates.json   what changed in Notion after the export: new games and edited values
//   scripts/import/corrections.json      Ángela's corrections
// It stops, without writing, when a control of docs/IMPORTACION.md fails.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSeed, checkSeed, summarize } from './import/build.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// What the export of 2026-12-11 holds (its informe.md). Another export needs these looked at again.
export const EXPORT_HOLDS = { games: 113, related: 320, withoutScore: 13, withoutReplay: 7, replayZero: 4 };
// What the collection holds once the updates from Notion are on top (2026-12-18): one more game, not scored yet,
// and three of the old ones got their Score.
export const EXPECTED = { games: 114, related: 320, withoutScore: 11, withoutReplay: 8, replayZero: 4 };

export function readExport(folder) {
  const read = name => JSON.parse(readFileSync(join(folder, name), 'utf8'));
  return { games: read('juegos.json'), fields: read('campos.json') };
}

export function defaultExportFolder() {
  return process.env.NOTION_EXPORT_DIR ?? resolve(ROOT, '..', 'Notion', 'export-boardgames');
}

const readJson = name => JSON.parse(readFileSync(join(ROOT, 'scripts', 'import', name), 'utf8'));
export const readCorrections = () => readJson('corrections.json');
export const readUpdates = () => readJson('notion-updates.json');

/** The export itself, before anything goes on top: if these fail, it is not the export this importer was written for. */
export function checkExport(exported, holds = EXPORT_HOLDS) {
  const count = test => exported.games.filter(test).length;
  const found = {
    games: exported.games.length,
    related: exported.games.reduce((total, game) => total + game.relacionados.length, 0),
    withoutScore: count(game => game.propiedades.Score === null),
    withoutReplay: count(game => game.propiedades.Replay === null),
    replayZero: count(game => game.propiedades.Replay === 0),
  };
  return Object.keys(holds).filter(key => found[key] !== holds[key]).map(key => `The export has ${key} = ${found[key]}, expected ${holds[key]}.`);
}

/**
 * The export with the new games of Notion after it. A new game takes the next number; one the export already has
 * (the same Notion id, or the same number) stops the import: after a new export, the updates file must be emptied.
 */
export function withNewGames(exported, updates) {
  const games = [...exported.games];
  for (const game of updates.games ?? []) {
    if (games.some(known => known.id_notion === game.id_notion)) throw new Error(`«${game.nombre}» (Notion id ${game.id_notion}) is already in the export: take it out of notion-updates.json.`);
    const next = games.length + 1;
    if (game.numero !== next) throw new Error(`«${game.nombre}» says it is game ${game.numero}, and the next number is ${next}.`);
    games.push(game);
  }
  return { ...exported, games };
}

/** Everything the importer applies on top of the export, in order: first what changed in Notion, then the corrections. */
export function allCorrections(corrections, updates) {
  return { ...corrections, notion: updates.changes ?? [] };
}

function main() {
  const args = process.argv.slice(2);
  const from = args.includes('--from') ? resolve(args[args.indexOf('--from') + 1] ?? '') : defaultExportFolder();
  const exported = readExport(from);
  const updates = readUpdates();
  const corrections = allCorrections(readCorrections(), updates);
  const source = withNewGames(exported, updates);
  const { seed, notes, applied } = buildSeed(source, corrections);
  const failures = [...checkExport(exported), ...checkSeed(seed, source, corrections, EXPECTED)];

  const appliedIn = group => applied.filter(item => item.group === group).length;
  console.log(`Export: ${from}`);
  console.log(`From Notion after the export: ${(updates.games ?? []).length} new game(s), ${appliedIn('notion')} edited value(s).`);
  console.log(`Corrections applied: ${appliedIn('decided')} decided, ${appliedIn('defaults')} by default (not confirmed yet).`);
  for (const policy of corrections.policies ?? []) console.log(`  [${policy.status}] ${policy.why}`);
  for (const note of notes) console.log(`  note: ${note}`);
  console.log(JSON.stringify(summarize(seed), null, 2));

  if (failures.length > 0) {
    console.error(`\n${failures.length} control(s) failed. Nothing was written.`);
    for (const failure of failures) console.error(`  - ${failure}`);
    process.exit(1);
  }
  console.log('\nAll controls passed.');
  if (args.includes('--check')) return;

  const out = join(ROOT, '.data', 'seed.json');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify({ importedAt: new Date().toISOString(), source: 'Notion export 2026-12-11, with the updates of scripts/import/notion-updates.json', ...seed }));
  console.log(`Written: ${out}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
