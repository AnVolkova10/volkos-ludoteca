import type { CSSProperties, ReactNode } from 'react';
import styles from './PawnArt.module.css';

// What the pawn's game is drawn with, all of it made here: the printed signs of the sheet (one stroke, one grid),
// the marks a pen leaves on it, and a die that tumbles. Nothing is traced from the game's own drawings.

export type SignName = 'heart' | 'coin' | 'virus' | 'key' | 'sword' | 'chest' | 'cage' | 'enemy' | 'exit' | 'pawn' | 'clock' | 'arrow';

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const solid = { fill: 'currentColor', stroke: 'none' } as const;
const SPIKES = [0, 45, 90, 135, 180, 225, 270, 315].map(degrees => {
  const x = Math.cos((degrees * Math.PI) / 180);
  const y = Math.sin((degrees * Math.PI) / 180);
  const at = (radius: number) => `${(12 + x * radius).toFixed(2)} ${(12 + y * radius).toFixed(2)}`;
  return { path: `M${at(5.6)}L${at(8.2)}`, tip: { cx: 12 + x * 9, cy: 12 + y * 9 } };
});

const SHAPES: Record<SignName, ReactNode> = {
  heart: <path {...line} d="M12 20.2S4.5 15.7 4.5 9.9A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 2.3c0 5.8-7.5 10.3-7.5 10.3Z" />,
  coin: <g {...line}><circle cx="12" cy="12" r="8.3" /><circle cx="12" cy="12" r="4.9" /></g>,
  virus: (
    <g {...line}>
      <circle cx="12" cy="12" r="4.3" />
      {SPIKES.map(spike => <path key={spike.path} d={spike.path} />)}
      {SPIKES.map(spike => <circle key={spike.path} {...solid} cx={spike.tip.cx} cy={spike.tip.cy} r="1.05" />)}
    </g>
  ),
  key: <g {...line}><circle cx="8" cy="8" r="3.7" /><path d="M10.7 10.7 19.6 19.6M15.6 15.6l2.2-2.2M18.2 18.2l1.9-1.9" /></g>,
  sword: <g {...line}><path d="M19.6 4.4 9.9 14.1M19.6 4.4h-3.4M19.6 4.4v3.4M6.7 11.7l5.6 5.6M9.4 14.6l-3.9 3.9" /><circle {...solid} cx="4.6" cy="19.4" r="1.3" /></g>,
  chest: <path {...line} d="M4 12V9.6A3.6 3.6 0 0 1 7.6 6h8.8A3.6 3.6 0 0 1 20 9.6V12M4 12h16v6.4a1.6 1.6 0 0 1-1.6 1.6H5.600A1.600 1.600 0 0 1 4 18.400V12ZM12 10.800v3.200" />,
  cage: <g {...line}><path d="M5.500 20V11a6.500 6.500 0 0 1 13 0v9M4 20h16M9 5.800V20M12 4.500V20M15 5.800V20" /><circle cx="12" cy="3.200" r="1.200" /></g>,
  // The rival: a solid piece, the one thing on the sheet printed in full ink.
  enemy: <path {...solid} d="M7 4h2.300v1.800h1.600V4h2.200v1.800h1.600V4H17v4.200l-1.600 1.500v5.100l1.700 2.400V18.500H6.900v-1.300l1.700-2.400V9.700L7 8.200V4ZM5.800 19.400h12.400V21H5.800v-1.600Z" />,
  exit: <path {...line} d="M7 21V4M7 5h10.500l-2.700 3.500 2.700 3.500H7" />,
  pawn: <path {...solid} d="M12 3a3.400 3.400 0 0 1 2.300 5.900h.700a1 1 0 0 1 0 2h-.900c.200 3.100 1.500 4.700 2.700 6.600H18a1.300 1.300 0 0 1 1.300 1.300V20a1 1 0 0 1-1 1H5.700a1 1 0 0 1-1-1v-1.200A1.300 1.300 0 0 1 6 17.500h1.200c1.200-1.900 2.500-3.500 2.700-6.600H9a1 1 0 0 1 0-2h.700A3.400 3.400 0 0 1 12 3Z" />,
  clock: <path {...line} d="M12 20.500a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM12 13.500V10M10 3.500h4M12 3.500v3" />,
  arrow: <path {...line} strokeWidth="2" d="M12 19V5M6 11l6-6 6 6" />,
};

/**
 * A printed sign of the sheet. Its size comes from the class, or from `size`. It always carries one of its own, so
 * that it is never drawn across the whole page while a stylesheet is still on its way.
 */
export function Sign({ name, size = 24, className }: { name: SignName; size?: number; className?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">{SHAPES[name]}</svg>;
}

/** A loop of pen around something that is now the pawn's. */
export function PenRing() {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" className={styles.ring} aria-hidden="true">
      <path pathLength={1} d="M22 4.500c9.500.800 14.500 7 14 15.500-.500 9-8 15.500-17 15S3.500 28 4.500 19 12 3 23.500 5.500" />
    </svg>
  );
}

/** A cross of pen over something spent. */
export function PenCross() {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" className={styles.cross} aria-hidden="true">
      <path pathLength={1} d="M4 4.500 16 16" /><path pathLength={1} d="M15.500 4 5 16.500" />
    </svg>
  );
}

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
// Which face of the cube carries each number, and how the cube turns to bring it to the front. Opposite faces add
// up to seven, as on a real die.
const FACES: { value: number; place: string }[] = [
  { value: 1, place: 'rotateY(0deg)' }, { value: 6, place: 'rotateY(180deg)' },
  { value: 3, place: 'rotateY(90deg)' }, { value: 4, place: 'rotateY(-90deg)' },
  { value: 5, place: 'rotateX(90deg)' }, { value: 2, place: 'rotateX(-90deg)' },
];
const TURNS: Record<number, [number, number]> = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 2: [90, 0] };

/**
 * A die: a cube with its six faces, resting a little turned so two more of them show. Each throw it is tossed, tumbles
 * and settles on `value`, which was decided before it left the hand.
 */
export function Die({ value, throws, dark = false, className }: { value: number; throws: number; dark?: boolean; className?: string }) {
  const [x, y] = TURNS[value] ?? TURNS[1];
  const cube: CSSProperties = { transform: `rotateX(${x + throws * 720}deg) rotateY(${y + throws * 1080}deg)` };
  return (
    <span className={`${styles.die} ${className ?? ''}`} data-dark={dark} data-toss={throws === 0 ? 'none' : throws % 2 === 1 ? 'a' : 'b'} aria-hidden="true">
      <span className={styles.ground} />
      <span className={styles.toss}>
        <span className={styles.tilt}>
          <span className={styles.cube} style={cube}>
            {FACES.map(face => (
              <span key={face.value} className={styles.face} style={{ transform: `${face.place} translateZ(calc(var(--die) / 2))` }}>
                {Array.from({ length: 9 }, (_, spot) => <i key={spot} data-on={PIPS[face.value].includes(spot)} />)}
              </span>
            ))}
          </span>
        </span>
      </span>
    </span>
  );
}
