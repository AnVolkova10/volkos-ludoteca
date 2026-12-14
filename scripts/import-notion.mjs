// Builds the first collection from the Notion export and leaves it in .data/seed.json, which git ignores.
//
//   npm run import                      reads ../Notion/export-boardgames (or NOTION_EXPORT_DIR)
//   npm run import -- --from <folder>   reads another copy of the export
//   npm run import -- --check           runs the controls and writes nothing
//
// The export is only read. Ángela's corrections live in scripts/import/corrections.json and go on top.
// It stops, without writing, when a control of docs/IMPORTACION.md fails.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSeed, checkSeed, summarize } from './import/build.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// What the export of 2026-12-11 holds (its informe.md). Another export needs these looked at again.
export const EXPECTED = { games: 113, related: 320, withoutScore: 13, withoutReplay: 7, replayZero: 4 };

export function readExport(folder) {
  const read = name => JSON.parse(readFileSync(join(folder, name), 'utf8'));
  return { games: read('juegos.json'), fields: read('campos.json') };
}

export function defaultExportFolder() {
  return process.env.NOTION_EXPORT_DIR ?? resolve(ROOT, '..', 'Notion', 'export-boardgames');
}

export function readCorrections() {
  return JSON.parse(readFileSync(join(ROOT, 'scripts', 'import', 'corrections.json'), 'utf8'));
}

function main() {
  const args = process.argv.slice(2);
  const from = args.includes('--from') ? resolve(args[args.indexOf('--from') + 1] ?? '') : defaultExportFolder();
  const exported = readExport(from);
  const corrections = readCorrections();
  const { seed, notes, applied } = buildSeed(exported, corrections);
  const failures = checkSeed(seed, exported, corrections, EXPECTED);

  console.log(`Export: ${from}`);
  console.log(`Corrections applied: ${applied.filter(item => item.group === 'decided').length} decided, ${applied.filter(item => item.group === 'defaults').length} by default (not confirmed yet).`);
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
  writeFileSync(out, JSON.stringify({ importedAt: new Date().toISOString(), source: 'Notion export 2026-12-11', ...seed }));
  console.log(`Written: ${out}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
