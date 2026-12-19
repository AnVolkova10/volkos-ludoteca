// Draws the provisional icon and the share image (1200 × 630) into public/. Run again after changing them:
//
//   npm run brand
//
// Provisional: a red meeple, until Ángela chooses the app's own mark. In the browser tab it has no background
// (Ángela, 18/12). The installed app's icon and the share image keep the paper: iOS paints a see-through icon black.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');
const PAPER = '#0a0f26';
const RED = '#d8392b';
const INK = '#f4f0e4';
const TOKEN = '#fffaf0';

const MEEPLE = 'M50 8C59 8 66 15 66 24C66 28 64.5 31.5 62 34C74 37 88 44 92 52C94 56 91 60 87 60L72 60C72 60 84 80 86 86C87.5 90 85 92 81 92L62 92C59 92 58 91 56.5 88L50 76L43.5 88C42 91 41 92 38 92L19 92C15 92 12.5 90 14 86C16 80 28 60 28 60L13 60C9 60 6 56 8 52C12 44 26 37 38 34C35.5 31.5 34 28 34 24C34 15 41 8 50 8Z';

// The tab icon: the meeple alone, as big as the square allows.
const tabIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <path d="${MEEPLE}" fill="${RED}"/>
</svg>`;

// The meeple sits inside the central 60 %, so a round or squircle mask (Android) never cuts it.
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="${PAPER}"/>
  <g transform="translate(20 20) scale(0.6)"><path d="${MEEPLE}" fill="${RED}"/></g>
</svg>`;

// A few stars behind, always the same ones.
let seed = 23;
const roll = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const STARS = Array.from({ length: 150 }, () => `<circle cx="${Math.round(roll() * 1200)}" cy="${Math.round(roll() * 630)}" r="${(0.6 + roll() * 1.4).toFixed(1)}" fill="#ffffff" opacity="${(0.25 + roll() * 0.6).toFixed(2)}"/>`).join('');

const box = (x, w, h, fill, lid) => `<g transform="translate(${x} ${470 - h})">
  <rect width="${w}" height="${h}" rx="8" fill="${fill}"/>
  <rect width="${w}" height="${Math.round(h * 0.16)}" rx="8" fill="${lid}"/>
  <circle cx="${w / 2}" cy="${h * 0.56}" r="${Math.min(w, h) * 0.22}" fill="${TOKEN}"/>
</g>`;

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${PAPER}"/>
  ${STARS}
  ${box(90, 120, 190, '#d8392b', '#b32c20')}
  ${box(226, 150, 150, '#f4c62a', '#d9ab14')}
  ${box(392, 110, 210, '#2f6fd6', '#2459b3')}
  ${box(518, 160, 160, '#2f9e5a', '#247f47')}
  ${box(694, 110, 180, '#7b4bc2', '#643aa3')}
  ${box(820, 140, 140, '#ef8a1f', '#cf7210')}
  ${box(976, 120, 200, '#e86aa6', '#cf4f8c')}
  <rect x="60" y="470" width="1080" height="22" rx="4" fill="#2f4a9c"/>
  <rect x="60" y="486" width="1080" height="6" fill="#1a2960"/>
  <g transform="translate(92 520) scale(0.7)"><path d="${MEEPLE}" fill="${RED}"/></g>
  <text x="180" y="578" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-weight="700" font-size="64" fill="${INK}">Volko's Ludoteca</text>
</svg>`;

// An .ico that holds one PNG: every browser that still asks for favicon.ico reads it.
function icoOf(png, size) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt8(size, 6);
  header.writeUInt8(size, 7);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18);
  return Buffer.concat([header, png]);
}

mkdirSync(join(PUBLIC, 'icons'), { recursive: true });
writeFileSync(join(PUBLIC, 'icons', 'ludoteca.svg'), tabIcon);
for (const size of [180, 192, 512]) {
  await sharp(Buffer.from(icon), { density: 600 }).resize(size, size).png().toFile(join(PUBLIC, 'icons', `ludoteca-${size}.png`));
}
writeFileSync(join(PUBLIC, 'icons', 'ludoteca.ico'), icoOf(await sharp(Buffer.from(tabIcon), { density: 300 }).resize(48, 48).png().toBuffer(), 48));
await sharp(Buffer.from(og)).jpeg({ quality: 88 }).toFile(join(PUBLIC, 'og.jpg'));
console.log('Written: public/icons/ludoteca.{svg,ico}, ludoteca-180/192/512.png and public/og.jpg');
