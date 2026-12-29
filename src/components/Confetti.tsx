import { useEffect, useRef, useState } from 'react';

// Confetti for the moment somebody wins: paper squares and round tokens in the colours of the game, thrown from the
// top of the screen and falling over everything, which stays usable underneath. Drawn here, on one canvas, with no
// library. It lasts a few seconds and leaves nothing behind. With «less motion» set on the device, nothing falls.

const LAST_MS = 3200;
/** A piece is still thrown this long after the burst starts: the fall comes in a wave, not all at once. */
const THROWN_OVER_MS = 500;

interface Piece { x: number; y: number; vx: number; vy: number; size: number; turn: number; spin: number; sway: number; colour: string; round: boolean; from: number }

function thrown(width: number, height: number, colours: string[]): Piece[] {
  // More pieces on a wider screen, but never a storm on a desk nor a drizzle on a phone.
  const count = Math.round(Math.min(220, Math.max(90, width / 5)));
  return Array.from({ length: count }, (_, index) => ({
    x: Math.random() * width,
    y: -20 - Math.random() * height * 0.25,
    vx: (Math.random() - 0.5) * 0.18,
    vy: 0.16 + Math.random() * 0.26,
    size: 7 + Math.random() * 8,
    turn: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.012,
    sway: Math.random() * Math.PI * 2,
    colour: colours[index % colours.length],
    round: index % 4 === 0,
    from: Math.random() * THROWN_OVER_MS,
  }));
}

/**
 * Counts each time `won` turns true, for <Confetti burst />. A game that was already won when the page opened is not
 * celebrated again: only the win that happens in front of whoever is looking.
 */
export function useWinBurst(won: boolean): number {
  const [burst, setBurst] = useState(0);
  const was = useRef(won);
  useEffect(() => {
    if (won && !was.current) setBurst(count => count + 1);
    was.current = won;
  }, [won]);
  return burst;
}

/** `burst` is a count: every time it grows, confetti falls once. `colours` are the game's own. */
export function Confetti({ burst, colours }: { burst: number; colours: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // The colours are read when the burst starts: a new list on every render must not start it again.
  const palette = useRef(colours);
  palette.current = colours;

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (burst === 0 || !element || !context || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = window.innerWidth;
    const height = window.innerHeight;
    element.width = Math.round(width * ratio);
    element.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const pieces = thrown(width, height, palette.current);
    const started = performance.now();
    let before = started;
    let frame = 0;

    const draw = (now: number) => {
      const elapsed = now - started;
      // A tab that was left and looked at again must not make the pieces jump.
      const step = Math.min(40, now - before);
      before = now;
      context.clearRect(0, 0, width, height);
      // Everything fades together at the end, so no piece stops in mid air.
      context.globalAlpha = Math.max(0, Math.min(1, (LAST_MS - elapsed) / 600));
      for (const piece of pieces) {
        if (elapsed < piece.from) continue;
        piece.vy += 0.00028 * step;
        piece.x += (piece.vx + Math.sin(piece.sway + elapsed * 0.004) * 0.05) * step;
        piece.y += piece.vy * step;
        piece.turn += piece.spin * step;
        if (piece.y > height + 20) continue;
        context.save();
        context.translate(piece.x, piece.y);
        context.rotate(piece.turn);
        // A piece of paper turning in the air shows now its face, now its edge.
        context.scale(1, Math.max(0.15, Math.abs(Math.cos(piece.turn * 1.7))));
        context.fillStyle = piece.colour;
        if (piece.round) {
          context.beginPath();
          context.arc(0, 0, piece.size * 0.5, 0, Math.PI * 2);
          context.fill();
        } else {
          context.fillRect(-piece.size * 0.5, -piece.size * 0.3, piece.size, piece.size * 0.6);
        }
        context.restore();
      }
      if (elapsed < LAST_MS) frame = requestAnimationFrame(draw);
      else context.clearRect(0, 0, width, height);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      context.clearRect(0, 0, width, height);
    };
  }, [burst]);

  return <canvas ref={canvas} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 60, width: '100%', height: '100%', pointerEvents: 'none' }} />;
}
