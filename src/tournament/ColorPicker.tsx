import { PERSON_COLORS } from '@/domain/tournament';
import { useT } from '@/i18n';
import styles from './Tournament.module.css';

/**
 * The colours someone can wear, to choose one: the ones the pieces of a game come in. The one chosen is named beside
 * the label. `none`: no colour at all can be chosen too. `taken`: the ones someone else wears, which are not offered.
 */
export function ColorPicker({ value, onChange, label, none = false, taken = [] }: { value: string; onChange: (color: string) => void; label: string; none?: boolean; taken?: string[] }) {
  const t = useT().tournament;
  return (
    <div className={styles.colorField}>
      <p className={styles.colorLabel}>{label}: <strong>{value ? t.colors[value] ?? value : t.noColor}</strong></p>
      <div className={styles.swatches} role="radiogroup" aria-label={label}>
        {none && <button type="button" role="radio" aria-checked={value === ''} aria-label={t.noColor} title={t.noColor} className={styles.swatch} data-color="none" onClick={() => onChange('')} />}
        {PERSON_COLORS.map(color => (
          <button key={color} type="button" role="radio" aria-checked={value === color} aria-label={t.colors[color]} title={t.colors[color]} className={styles.swatch} data-color={color} disabled={taken.includes(color) && value !== color} onClick={() => onChange(color)} />
        ))}
      </div>
    </div>
  );
}
