import { useMemo } from 'react';
import { drawn, type Constellation as Sign } from '@/domain/zodiac';
import { useLang } from '@/i18n';
import styles from './Constellation.module.css';

/**
 * A constellation as a chart draws it: fine lines, and its stars the bigger the brighter, the brightest one in the
 * third colour. Under it, its name. Its colours are the page's, so it reads by day and by night.
 */
export function Constellation({ sign, width = 92, height = 66 }: { sign: Sign; width?: number; height?: number }) {
  const lang = useLang();
  const figure = useMemo(() => drawn(sign, width, height), [sign, width, height]);
  const name = lang === 'es' ? sign.es : sign.en;
  return (
    <figure className={styles.sign}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none" role="img" aria-label={name}>
        {figure.lines.map((line, index) => <path key={index} className={styles.line} d={`M${line.map(point => point.join(' ')).join(' ')}`} />)}
        {figure.stars.map((star, index) => <circle key={index} className={star.brightest ? styles.brightest : styles.star} cx={star.x} cy={star.y} r={star.r} />)}
      </svg>
      <figcaption aria-hidden="true">{name}</figcaption>
    </figure>
  );
}
