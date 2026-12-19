// The sky behind the app: five of them, drawn here with gradients and dots. No pictures: nothing to download and
// nothing borrowed. Each is always the same sky (the dice are loaded with a fixed seed), whatever the screen.

export const SKIES = [1, 2, 3, 4, 5] as const;
export type Sky = (typeof SKIES)[number];
/** 1 a violet nebula · 2 the Milky Way · 3 an aurora · 4 constellations and a zodiac wheel · 5 an eclipse. */
export const DEFAULT_SKY: Sky = 4;

type Brush = CanvasRenderingContext2D;

/** Always the same run of numbers for the same seed. */
function dice(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rgba = (hex: string, alpha: number) => {
  const [r, g, b] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

function base(brush: Brush, w: number, h: number, stops: string[]) {
  const gradient = brush.createLinearGradient(0, 0, 0, h);
  stops.forEach((colour, index) => gradient.addColorStop(index / (stops.length - 1), colour));
  brush.globalCompositeOperation = 'source-over';
  brush.fillStyle = gradient;
  brush.fillRect(0, 0, w, h);
}

/** A soft cloud of light, added to what is there. */
function glow(brush: Brush, x: number, y: number, radius: number, colour: string, alpha: number) {
  const gradient = brush.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, rgba(colour, alpha));
  gradient.addColorStop(0.5, rgba(colour, alpha * 0.4));
  gradient.addColorStop(1, rgba(colour, 0));
  brush.globalCompositeOperation = 'lighter';
  brush.fillStyle = gradient;
  brush.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

const STAR_COLOURS = ['#ffffff', '#ffffff', '#dfe7ff', '#cfd9ff', '#fff1d6', '#ffe2b8'];

function star(brush: Brush, x: number, y: number, radius: number, colour: string, alpha: number, unit: number) {
  brush.globalCompositeOperation = 'lighter';
  if (radius > 1.05 * unit) {
    glow(brush, x, y, radius * 7, colour, alpha * 0.22);
    // The brightest ones glint: a thin cross.
    brush.strokeStyle = rgba(colour, alpha * 0.5);
    brush.lineWidth = Math.max(0.6, 0.5 * unit);
    brush.beginPath();
    brush.moveTo(x - radius * 5, y); brush.lineTo(x + radius * 5, y);
    brush.moveTo(x, y - radius * 5); brush.lineTo(x, y + radius * 5);
    brush.stroke();
  }
  brush.fillStyle = rgba(colour, alpha);
  brush.beginPath();
  brush.arc(x, y, radius, 0, Math.PI * 2);
  brush.fill();
}

function field(brush: Brush, roll: () => number, w: number, h: number, unit: number, density: number, colours = STAR_COLOURS) {
  const count = Math.round((w * h) / (unit * unit) / 1100 * density);
  for (let index = 0; index < count; index += 1) {
    const big = roll() < 0.035;
    star(brush, roll() * w, roll() * h, (big ? 1.1 + roll() * 0.7 : 0.35 + roll() * 0.6) * unit, colours[Math.floor(roll() * colours.length)], 0.35 + roll() * 0.65, unit);
  }
}

/** Roughly bell-shaped, around 0. */
const bell = (roll: () => number) => (roll() + roll() + roll() + roll() - 2) / 2;

function nebula(brush: Brush, w: number, h: number, unit: number) {
  const roll = dice(11);
  base(brush, w, h, ['#050716', '#0a1030', '#131a4a', '#0a0f2c']);
  const size = Math.max(w, h);
  const colours = ['#7b3fd0', '#c23a9a', '#2f6fd6', '#7b3fd0', '#1fa3b0', '#e0568a'];
  // The cloud crosses the sky from one corner to the other.
  for (let index = 0; index < 16; index += 1) {
    const along = roll();
    glow(brush, w * (0.02 + along * 0.96) + bell(roll) * size * 0.12, h * (0.92 - along * 0.84) + bell(roll) * size * 0.16, size * (0.16 + roll() * 0.26), colours[index % colours.length], 0.07 + roll() * 0.07);
  }
  glow(brush, w * 0.72, h * 0.22, size * 0.2, '#ffd6f2', 0.07);
  field(brush, roll, w, h, unit, 1);
}

function milkyWay(brush: Brush, w: number, h: number, unit: number) {
  const roll = dice(23);
  base(brush, w, h, ['#03050e', '#070b1e', '#0b1230', '#060916']);
  const reach = Math.hypot(w, h);
  brush.save();
  brush.translate(w / 2, h / 2);
  brush.rotate(-0.52);
  // The band: a river of pale light, warm at its heart, and a crowd of stars along it.
  for (let index = 0; index < 26; index += 1) {
    const x = (roll() - 0.5) * reach;
    const warm = Math.abs(x) < reach * 0.16;
    glow(brush, x, bell(roll) * reach * 0.05, reach * (0.07 + roll() * 0.11), warm ? '#f3d9a4' : '#aebcff', warm ? 0.075 : 0.05);
  }
  const crowd = Math.round((w * h) / (unit * unit) / 340);
  for (let index = 0; index < crowd; index += 1) {
    star(brush, (roll() - 0.5) * reach, bell(roll) * reach * 0.11, (0.3 + roll() * 0.55) * unit, STAR_COLOURS[Math.floor(roll() * STAR_COLOURS.length)], 0.25 + roll() * 0.6, unit);
  }
  // Lanes of dust through the middle of it.
  brush.globalCompositeOperation = 'source-over';
  for (let index = 0; index < 9; index += 1) {
    const x = (roll() - 0.5) * reach * 0.9;
    const y = bell(roll) * reach * 0.025;
    const radius = reach * (0.03 + roll() * 0.05);
    const gradient = brush.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, 'rgba(3, 5, 14, 0.55)');
    gradient.addColorStop(1, 'rgba(3, 5, 14, 0)');
    brush.fillStyle = gradient;
    brush.save();
    brush.translate(x, y); brush.scale(2.6, 0.5); brush.translate(-x, -y);
    brush.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    brush.restore();
  }
  brush.restore();
  field(brush, roll, w, h, unit, 0.8);
}

function aurora(brush: Brush, w: number, h: number, unit: number) {
  const roll = dice(37);
  base(brush, w, h, ['#030a16', '#061627', '#0a1834', '#0a0e2a']);
  field(brush, roll, w, h, unit, 0.8);
  const ribbons = [{ colour: '#3fe0a0', at: 0.3, phase: 0.4 }, { colour: '#39c5d6', at: 0.42, phase: 2.1 }, { colour: '#8a6bf0', at: 0.2, phase: 4.2 }];
  for (const ribbon of ribbons) {
    for (let step = 0; step <= 46; step += 1) {
      const t = step / 46;
      const x = t * w * 1.1 - w * 0.05;
      const y = h * (ribbon.at + 0.09 * Math.sin(t * 5.2 + ribbon.phase) + 0.04 * Math.sin(t * 13 + ribbon.phase * 2));
      const radius = Math.max(w, h) * (0.035 + 0.02 * Math.sin(t * 9 + ribbon.phase));
      // A curtain: each puff of light is pulled tall.
      brush.save();
      brush.translate(x, y); brush.scale(1, 5.2); brush.translate(-x, -y);
      glow(brush, x, y, radius, ribbon.colour, 0.05 + 0.03 * Math.sin(t * 7 + ribbon.phase));
      brush.restore();
    }
  }
  glow(brush, w * 0.5, h * 1.05, Math.max(w, h) * 0.5, '#1b3a6b', 0.25);
}

function constellations(brush: Brush, w: number, h: number, unit: number) {
  const roll = dice(53);
  const gold = '#e9c46a';
  base(brush, w, h, ['#070720', '#0d0e36', '#17124a', '#0b0a2a']);
  const size = Math.max(w, h);
  glow(brush, w * 0.12, h * 0.9, size * 0.42, '#5b2fb0', 0.12);
  glow(brush, w * 0.86, h * 0.26, size * 0.36, '#2f3fb8', 0.13);
  glow(brush, w * 0.5, h * 0.5, size * 0.5, '#3a1f7a', 0.06);
  field(brush, roll, w, h, unit, 0.75);

  // A wheel of the zodiac, faint, turning behind everything.
  const cx = w * 0.84;
  const cy = h * 0.27;
  const radius = Math.min(w, h) * 0.36;
  brush.globalCompositeOperation = 'lighter';
  brush.strokeStyle = rgba(gold, 0.22);
  brush.lineWidth = Math.max(0.8, 0.7 * unit);
  for (const ring of [1, 0.86, 0.6, 0.22]) { brush.beginPath(); brush.arc(cx, cy, radius * ring, 0, Math.PI * 2); brush.stroke(); }
  for (let tick = 0; tick < 72; tick += 1) {
    const angle = (tick / 72) * Math.PI * 2;
    const inner = tick % 6 === 0 ? 0.6 : 0.93;
    brush.beginPath();
    brush.moveTo(cx + Math.cos(angle) * radius * inner, cy + Math.sin(angle) * radius * inner);
    brush.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    brush.stroke();
  }
  // A twelve-pointed star in its heart, and a bead for each house.
  brush.strokeStyle = rgba(gold, 0.14);
  brush.beginPath();
  for (let point = 0; point <= 12; point += 1) {
    const angle = ((point * 5) / 12) * Math.PI * 2 - Math.PI / 2;
    brush[point === 0 ? 'moveTo' : 'lineTo'](cx + Math.cos(angle) * radius * 0.6, cy + Math.sin(angle) * radius * 0.6);
  }
  brush.stroke();
  for (let house = 0; house < 12; house += 1) {
    const angle = ((house + 0.5) / 12) * Math.PI * 2;
    star(brush, cx + Math.cos(angle) * radius * 0.73, cy + Math.sin(angle) * radius * 0.73, 1.3 * unit, gold, 0.75, unit);
  }

  // Constellations: a handful of gold stars each, joined by a thread.
  const groups = Math.max(5, Math.round((w * h) / (unit * unit) / 150000));
  for (let group = 0; group < groups; group += 1) {
    let x = w * (0.06 + roll() * 0.74);
    let y = h * (0.1 + roll() * 0.8);
    let heading = roll() * Math.PI * 2;
    const points: [number, number][] = [[x, y]];
    const length = 4 + Math.floor(roll() * 4);
    for (let step = 0; step < length; step += 1) {
      heading += (roll() - 0.5) * 1.9;
      const stride = (38 + roll() * 46) * unit;
      x += Math.cos(heading) * stride;
      y += Math.sin(heading) * stride;
      points.push([x, y]);
    }
    brush.globalCompositeOperation = 'lighter';
    brush.strokeStyle = rgba(gold, 0.34);
    brush.lineWidth = Math.max(0.8, 0.7 * unit);
    brush.beginPath();
    points.forEach(([px, py], index) => brush[index === 0 ? 'moveTo' : 'lineTo'](px, py));
    stroke(brush);
    for (const [px, py] of points) star(brush, px, py, (1.15 + roll() * 0.5) * unit, gold, 0.9, unit);
  }
}

const stroke = (brush: Brush) => brush.stroke();

function eclipse(brush: Brush, w: number, h: number, unit: number) {
  const roll = dice(71);
  base(brush, w, h, ['#02030a', '#060918', '#0a1030', '#0b1338']);
  field(brush, roll, w, h, unit, 0.55);
  const cx = w * 0.79;
  const cy = h * 0.25;
  const radius = Math.min(w, h) * 0.13;
  // The corona: light spilling round a black disc, and rays far out.
  brush.globalCompositeOperation = 'lighter';
  for (let ray = 0; ray < 18; ray += 1) {
    const angle = roll() * Math.PI * 2;
    const reach = radius * (2.4 + roll() * 3.2);
    const wide = 0.05 + roll() * 0.08;
    const gradient = brush.createRadialGradient(cx, cy, radius, cx, cy, reach);
    gradient.addColorStop(0, 'rgba(255, 226, 190, 0.11)');
    gradient.addColorStop(1, 'rgba(255, 226, 190, 0)');
    brush.fillStyle = gradient;
    brush.beginPath();
    brush.moveTo(cx, cy);
    brush.arc(cx, cy, reach, angle - wide, angle + wide);
    brush.closePath();
    brush.fill();
  }
  const corona = brush.createRadialGradient(cx, cy, radius * 0.9, cx, cy, radius * 3);
  corona.addColorStop(0, 'rgba(255, 240, 214, 0.95)');
  corona.addColorStop(0.08, 'rgba(255, 214, 170, 0.5)');
  corona.addColorStop(0.3, 'rgba(160, 150, 255, 0.16)');
  corona.addColorStop(1, 'rgba(120, 130, 255, 0)');
  brush.fillStyle = corona;
  brush.fillRect(cx - radius * 3, cy - radius * 3, radius * 6, radius * 6);
  brush.globalCompositeOperation = 'source-over';
  brush.fillStyle = '#02030a';
  brush.beginPath();
  brush.arc(cx, cy, radius, 0, Math.PI * 2);
  brush.fill();
  glow(brush, w * 0.3, h * 1.1, Math.max(w, h) * 0.55, '#2a3a9a', 0.2);
}

const PAINTERS: Record<Sky, (brush: Brush, w: number, h: number, unit: number) => void> = { 1: nebula, 2: milkyWay, 3: aurora, 4: constellations, 5: eclipse };

/** Paints a sky over the whole canvas. `unit` is how many canvas pixels make one on the screen. */
export function paintSky(brush: Brush, w: number, h: number, sky: Sky, unit = 1): void {
  brush.save();
  PAINTERS[sky](brush, w, h, unit);
  brush.restore();
  brush.globalCompositeOperation = 'source-over';
}
