import type { CSSProperties, ReactNode } from 'react';
import styles from './ui.module.css';

const KNOWN = new Set(['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'gray', 'default']);

/** The style of a piece colour. A colour the app does not know reads as the plain one. */
export function hueStyle(color: string): CSSProperties {
  const hue = KNOWN.has(color) ? color : 'default';
  return { '--chip': `var(--c-${hue})`, '--chip-ink': `var(--k-${hue})` } as CSSProperties;
}

/** An option of a classification, in its colour. As a button it is a filter that is on or off. */
export function Chip({ color = 'default', children, pressed, onToggle, quiet = false }: {
  color?: string;
  children: ReactNode;
  pressed?: boolean;
  onToggle?: () => void;
  quiet?: boolean;
}) {
  if (!onToggle) return <span className={`${styles.chip} ${quiet ? styles.quiet : ''}`} style={hueStyle(color)}>{children}</span>;
  return (
    <button type="button" className={`${styles.chip} ${styles.toggle}`} style={hueStyle(color)} aria-pressed={pressed === true} onClick={onToggle}>
      {children}
    </button>
  );
}
