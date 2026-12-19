// The sky behind the app: the Milky Way, drawn here with gradients and dots. No picture: nothing to download and
// nothing borrowed. It is always the same sky (the dice are loaded with a fixed seed), whatever the screen.
// Ángela chose it among five on 19/12/2026; the other four are in the history of the repo.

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

/** Paints the sky over the whole canvas. `unit` is how many canvas pixels make one on the screen. */
export function paintSky(brush: Brush, w: number, h: number, unit = 1): void {
  brush.save();
  milkyWay(brush, w, h, unit);
  brush.restore();
  brush.globalCompositeOperation = 'source-over';
}
