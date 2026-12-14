import { complexitySteps } from '@/domain/format';
import styles from './ui.module.css';

/** Complexity from 1 to 5 by halves, as five dots. Without a value the dots are there, faded: not loaded, not zero. */
export function Steps({ value, label }: { value: number | null; label: string }) {
  return (
    <span className={styles.steps} data-empty={value === null} role="img" aria-label={value === null ? `${label}: —` : `${label}: ${value}`}>
      {complexitySteps(value).map((fill, index) => <span key={index} className={styles.step} data-fill={fill} />)}
    </span>
  );
}
