import styles from './Tournament.module.css';

/** The colour someone wears, as a dot. It says nothing by itself: the name is always beside it. */
export function Dot({ color, size = 12 }: { color: string; size?: number }) {
  return <span className={styles.dot} data-color={color} style={{ width: size, height: size }} aria-hidden="true" />;
}
