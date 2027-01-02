import { useLight } from '@/app/light';
import { useT } from '@/i18n';
import styles from './LightSwitch.module.css';

/** The button that turns the page to day or to night: it shows the light it would change to. */
export function LightSwitch() {
  const t = useT();
  const { light, toggle } = useLight();
  const label = light === 'day' ? t.toNight : t.toDay;
  return (
    <button type="button" className={styles.light} onClick={toggle} aria-label={label} title={label}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {light === 'day'
          ? <path d="M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5z" />
          : <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" /></>}
      </svg>
    </button>
  );
}
