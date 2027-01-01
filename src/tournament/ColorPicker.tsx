import { PERSON_COLORS } from '@/domain/tournament';
import { useT } from '@/i18n';
import styles from './Tournament.module.css';

/** The ten colours someone can wear, to choose one. */
export function ColorPicker({ value, onChange, label }: { value: string; onChange: (color: string) => void; label: string }) {
  const t = useT().tournament;
  return (
    <div className={styles.swatches} role="radiogroup" aria-label={label}>
      {PERSON_COLORS.map(color => (
        <button key={color} type="button" role="radio" aria-checked={value === color} aria-label={t.colors[color]} title={t.colors[color]} className={styles.swatch} data-color={color} onClick={() => onChange(color)} />
      ))}
    </div>
  );
}
