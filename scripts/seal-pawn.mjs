// Seals the sheets of the pawn's game so that the published page can show them only to whoever has the link.
//
//   node scripts/seal-pawn.mjs                    seals .data/peon/*.json into public/peon/hojas.sealed
//   node scripts/seal-pawn.mjs --hasta 2027-01-15 the same, and the page stops showing them after that day, by the
//                                                 calendar of Buenos Aires. A notice, not a lock: whoever has the
//                                                 link can still open the file
//   node scripts/seal-pawn.mjs --quitar           removes the sealed file. Published, this is what takes the sheets
//                                                 down: the link stops working
//
// The sheets are the publisher's: they never go to git as they are. What goes is a file nobody can read without the
// key, and the key travels only inside the link. The key is kept in .data/peon/llave.txt, which git ignores, so that
// the link stays the same when the sheets are sealed again; the link is written to .data/peon/link.txt and never
// shown on screen, because what a terminal prints ends up in logs.
import { createCipheriv, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const SHEETS = '.data/peon';
const KEY_FILE = `${SHEETS}/llave.txt`;
const LINK_FILE = `${SHEETS}/link.txt`;
const OUT = 'public/peon/hojas.sealed';
const SITE = 'https://volkoteca.vercel.app';

const args = process.argv.slice(2);
if (args.includes('--quitar')) {
  rmSync(OUT, { force: true });
  console.log(`Removed ${OUT}. Publish for the link to stop working.`);
  process.exit(0);
}

const untilAt = args.indexOf('--hasta');
const until = untilAt >= 0 ? args[untilAt + 1] : null;
if (until !== null && !/^\d{4}-\d{2}-\d{2}$/.test(until ?? '')) {
  console.error('--hasta takes a day as YYYY-MM-DD');
  process.exit(1);
}

const files = existsSync(SHEETS) ? readdirSync(SHEETS).filter(name => name.endsWith('.json')).sort() : [];
if (files.length === 0) {
  console.error(`No sheets in ${SHEETS}.`);
  process.exit(1);
}
const sheets = files.map(name => JSON.parse(readFileSync(`${SHEETS}/${name}`, 'utf8')));

const key = existsSync(KEY_FILE) ? Buffer.from(readFileSync(KEY_FILE, 'utf8').trim(), 'base64url') : randomBytes(32);
if (key.length !== 32) {
  console.error(`${KEY_FILE} does not hold a key. Delete it to make a new one (the old link stops working).`);
  process.exit(1);
}
writeFileSync(KEY_FILE, `${key.toString('base64url')}\n`);

// AES-256-GCM: twelve bytes of nonce, then what is sealed with its tag at the end, as the browser expects it.
const nonce = randomBytes(12);
const cipher = createCipheriv('aes-256-gcm', key, nonce);
const sealed = Buffer.concat([nonce, cipher.update(JSON.stringify({ until, sheets })), cipher.final(), cipher.getAuthTag()]);
mkdirSync('public/peon', { recursive: true });
writeFileSync(OUT, sealed);

console.log(`Sealed ${files.length} sheet(s) into ${OUT}${until ? `, shown until ${until}` : ''}.`);
writeFileSync(LINK_FILE, `${SITE}/#/peon?llave=${key.toString('base64url')}\n`);
console.log(`The link, for once this is published, is in ${LINK_FILE}.`);
