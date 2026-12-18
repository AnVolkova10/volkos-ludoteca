// One command to try the app on this machine and on a phone in the same network:
// the local backend and the dev server together. Ctrl+C stops both.
//
//   npm run dev:local
import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// VITE_LOCAL_BACKEND: the app asks the local backend even when .env has the address of the real one.
const run = (script, args = []) => spawn(process.execPath, [join(ROOT, script), ...args], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, VITE_LOCAL_BACKEND: '1' } });

const children = [run('scripts/local-backend.mjs'), run('node_modules/vite/bin/vite.js')];
const stop = () => children.forEach(child => child.kill());
children.forEach(child => child.on('exit', code => { stop(); process.exit(code ?? 0); }));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

const addresses = Object.values(networkInterfaces()).flat().filter(item => item && item.family === 'IPv4' && !item.internal).map(item => item.address);
setTimeout(() => {
  console.log('\nOn a phone in the same Wi-Fi, open:');
  for (const address of addresses) console.log(`  http://${address}:5183/`);
}, 1500);
