// Publishes the backend (apps-script/) with clasp, one step at a time. It never prints ids or addresses.
//
//   npm run backend:release -- push               uploads the .gs files; the live web app does not change yet
//   npm run backend:release -- version "what"     makes an immutable version of what was pushed and says its number
//   npm run backend:release -- deploy <n> "what"  FIRST TIME ONLY: creates the web app on version n and writes its
//                                                 address to .env (VITE_APPS_SCRIPT_URL), which git ignores
//   npm run backend:release -- promote <n> "what" moves the web app to version n. Its address does not change
//   npm run backend:release -- check              asks the live web app for the collection and compares it with
//                                                 .data/seed.json, and says how long it took
//
// A normal release: npm test, push, version, promote, check. Going back: promote <the earlier version>.
// Simpler than volkos-food's: it does not try the version on a temporary deployment first. While the backend only
// reads, a bad version cannot damage the sheet, and going back is one command.
//
// The script id is in apps-script/.clasp.json and the Google login in ~/.clasprc.json, both outside git.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { collectionOf } from './lib/tabs.mjs';
import { differences } from './sheets.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// With a lower-case drive letter clasp takes the folder for a symlink and refuses to push.
const PROJECT = join(ROOT, 'apps-script').replace(/^[a-z]:/, drive => drive.toUpperCase());
const ENV_FILE = join(ROOT, '.env');
const CLASP = '@google/clasp@3.4.1';
const URL_NAME = 'VITE_APPS_SCRIPT_URL';

const fail = message => { console.error(message); process.exit(1); };
// After a request: ending the process at once trips Node on Windows, so the code is set and the function returns.
const miss = message => { console.error(message); process.exitCode = 1; };
const maskIds = text => text.replace(/AKfy[A-Za-z0-9_-]+/g, 'AKfy…').replace(/\b1[A-Za-z0-9_-]{40,}\b/g, '1…');

function clasp(...args) {
  // npx runs through node itself, without a shell, so descriptions keep their accents and quotes on Windows too.
  const npx = process.platform === 'win32'
    ? [process.execPath, join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npx-cli.js')]
    : ['npx'];
  try {
    return execFileSync(npx[0], [...npx.slice(1), '-y', CLASP, ...args], { cwd: PROJECT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    fail(`clasp ${args[0]} failed: ${maskIds(`${error.stdout ?? ''}${error.stderr ?? ''}`.trim() || error.message)}`);
  }
}

const claspJson = output => JSON.parse(output.slice(output.search(/[[{]/)));
const liveUrl = () => (existsSync(ENV_FILE) ? parseEnv(readFileSync(ENV_FILE, 'utf8'))[URL_NAME] ?? '' : '');
const deploymentIdOf = url => /\/s\/([A-Za-z0-9_-]+)\/exec/.exec(url)?.[1] ?? '';
const versionArg = value => (/^\d+$/.test(value ?? '') ? value : fail('Say which version: a number.'));
const textArg = value => (value && value.trim() ? value.trim() : fail('Say in a few words what this version changes.'));

async function check() {
  const url = liveUrl();
  if (!url) fail(`There is no web app yet: .env has no ${URL_NAME}.`);
  const seedFile = join(ROOT, '.data', 'seed.json');
  if (!existsSync(seedFile)) fail('There is no collection to compare with: run `npm run import` first.');
  const seed = collectionOf(JSON.parse(readFileSync(seedFile, 'utf8')));
  const started = Date.now();
  const response = await fetch(`${url}?action=getBootstrap`, { redirect: 'follow' });
  const text = await response.text();
  const took = Date.now() - started;
  let answer;
  try { answer = JSON.parse(text); } catch {
    // Google's own page instead of the backend's answer.
    return miss(`The web app did not answer JSON (HTTP ${response.status}, ${took} ms): Google is not letting the request in. See «Si el web app no contesta» in apps-script/README.md.`);
  }
  if (!answer.ok) return miss(`The web app answered, and refused (${took} ms): ${(answer.errors ?? []).map(issue => `${issue.code}: ${issue.message}`).join(' | ')}`);
  const found = differences(seed, answer.data);
  if (found.length > 0) return miss(`The web app answered in ${took} ms, but its collection differs from .data/seed.json:\n${found.map(line => `  - ${line}`).join('\n')}`);
  console.log(`The live web app answers the collection, the same as .data/seed.json: ${answer.data.games.length} games in ${took} ms (${Math.round(text.length / 1024)} KB).`);
}

const [command, ...args] = process.argv.slice(2);
switch (command) {
  case 'push': {
    // --force: without a terminal clasp skips the push, in silence, when the manifest differs from the remote one.
    const output = clasp('push', '--force', '--json');
    if (!output.includes('[') && !output.includes('{')) fail('clasp pushed nothing. Check `npx @google/clasp status` in apps-script/.');
    console.log(`Pushed: ${maskIds(output.trim()).slice(0, 600)}`);
    break;
  }
  case 'version': {
    const answer = claspJson(clasp('create-version', textArg(args[0]), '--json'));
    console.log(`Version ${answer.versionNumber ?? answer.version ?? JSON.stringify(answer)} created.`);
    break;
  }
  case 'deploy': {
    if (liveUrl()) fail(`.env already has ${URL_NAME}: the web app exists. Use promote, or the app's address would change.`);
    const answer = claspJson(clasp('create-deployment', '-V', versionArg(args[0]), '-d', textArg(args[1]), '--json'));
    const id = answer.deploymentId ?? answer.id;
    if (!id) fail(`clasp created no deployment: ${maskIds(JSON.stringify(answer))}`);
    const line = `${URL_NAME}=https://script.google.com/macros/s/${id}/exec\n`;
    writeFileSync(ENV_FILE, `${existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8').replace(/\n?$/, '\n') : '# The backend the app talks to. Ignored by git: never commit it.\n'}${line}`);
    console.log(`Web app created on version ${args[0]}. Its address is in .env (${URL_NAME}).`);
    break;
  }
  case 'promote': {
    const id = deploymentIdOf(liveUrl());
    if (!id) fail(`.env has no ${URL_NAME}: create the web app first with deploy.`);
    clasp('update-deployment', id, '-V', versionArg(args[0]), '-d', textArg(args[1]), '--json');
    console.log(`The web app is now on version ${args[0]}.`);
    break;
  }
  case 'check':
    await check();
    break;
  default:
    fail('Usage: npm run backend:release -- push | version "what" | deploy <n> "what" | promote <n> "what" | check');
}
