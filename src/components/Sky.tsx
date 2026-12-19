import { useEffect, useRef } from 'react';
import { SKIES, paintSky, type Sky as SkyKind } from '@/app/sky';
import { useT } from '@/i18n';
import { usePrefs } from '@/store/usePrefs';
import styles from './Sky.module.css';

/** The sky behind everything. It is painted once, and again only when the screen gets wider or clearly taller. */
export function Sky() {
  const sky = usePrefs(state => state.sky);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const node = canvas.current;
    if (!node) return undefined;
    let painted = { width: 0, height: 0 };
    const paint = () => {
      const width = window.innerWidth;
      // A phone's bars come and go and change the height by a little: the sky is painted tall enough for both.
      const height = Math.max(window.innerHeight, document.documentElement.clientHeight) + 120;
      if (width === painted.width && height <= painted.height) return;
      painted = { width, height };
      const unit = Math.min(window.devicePixelRatio || 1, 2);
      node.width = Math.round(width * unit);
      node.height = Math.round(height * unit);
      node.style.height = `${height}px`;
      const brush = node.getContext('2d');
      if (brush) paintSky(brush, node.width, node.height, sky, unit);
    };
    paint();
    let timer = 0;
    const later = () => { window.clearTimeout(timer); timer = window.setTimeout(paint, 150); };
    window.addEventListener('resize', later);
    return () => { window.clearTimeout(timer); window.removeEventListener('resize', later); };
  }, [sky]);

  return <canvas ref={canvas} className={styles.sky} aria-hidden="true" />;
}

/** To try the five skies. For whoever edits, while one is being chosen. */
export function SkyPicker() {
  const t = useT();
  const sky = usePrefs(state => state.sky);
  const setSky = usePrefs(state => state.setSky);
  return (
    <div className={styles.picker} role="group" aria-label={t.sky.label}>
      <span>{t.sky.label}</span>
      {SKIES.map((kind: SkyKind) => (
        <button key={kind} type="button" aria-pressed={sky === kind} onClick={() => setSky(kind)} title={t.sky.names[kind - 1]} aria-label={`${kind}: ${t.sky.names[kind - 1]}`}>{kind}</button>
      ))}
      <span className={styles.chosen}>{t.sky.names[sky - 1]}</span>
    </div>
  );
}
