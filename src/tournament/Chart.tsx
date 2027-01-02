import styles from './Tournament.module.css';

export interface ChartLine { id: string; name: string; color: string; values: number[] }

/**
 * How points grew: a line a person, from zero, a step for each game (or each edition), and at the end of each line
 * the name and the total. The names at the right are kept apart when two lines end close together.
 */
export function Chart({ lines: given, ticks: marks_, label, format }: { lines: ChartLine[]; ticks: string[]; label: string; format: (value: number) => string }) {
  if (marks_.length === 0 || given.length === 0) return null;
  // Every line starts from nothing, before the first game: nobody begins in the air.
  const ticks = ['', ...marks_];
  const lines = given.map(line => ({ ...line, values: [0, ...line.values] }));
  const steps = ticks.length;
  const width = 340;
  const height = 210;
  const [left, right, top, foot] = [22, 96, 12, 34];
  const most = Math.max(1, ...lines.flatMap(line => line.values));
  // A round number above the most, for the top line of the chart.
  const ceiling = most <= 5 ? 5 : Math.ceil(most / 5) * 5;
  const x = (step: number) => (steps === 1 ? left + (width - left - right) / 2 : left + (step * (width - left - right)) / (steps - 1));
  const y = (value: number) => height - foot - (value / ceiling) * (height - foot - top);
  const marks = [0, ceiling / 2, ceiling].filter((value, index, all) => Number.isInteger(value) && all.indexOf(value) === index);
  const ends = [...lines].map(line => ({ line, at: y(line.values[steps - 1] ?? 0) })).sort((a, b) => a.at - b.at);
  // Names are written from the top down, each at least a line under the one before.
  let last = -99;
  const named = ends.map(end => { last = Math.max(end.at + 5, last + 16); return { ...end, text: last }; });
  const first = Math.max(...lines.map(line => line.values[steps - 1] ?? 0));
  return (
    <svg className={styles.chart} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      {marks.map(value => (
        <g key={value}>
          <line className={styles.axis} x1={left - 4} x2={width - right + 6} y1={y(value)} y2={y(value)} strokeDasharray={value === 0 ? undefined : '2 4'} />
          <text className={styles.dim} x={0} y={y(value) + 4} fontSize={11}>{format(value)}</text>
        </g>
      ))}
      {ticks.map((tick, step) => <text key={step} x={x(step)} y={height - 10} fontSize={steps > 8 ? 11 : 15} textAnchor="middle">{tick}</text>)}
      {named.map(({ line, text }) => (
        <g key={line.id} className={styles.tone} data-color={line.color}>
          <polyline points={line.values.map((value, step) => `${x(step).toFixed(1)},${y(value).toFixed(1)}`).join(' ')} />
          {line.values.map((value, step) => <circle key={step} cx={x(step)} cy={y(value)} r={3.4} />)}
          <text x={width - right + 12} y={text} fontSize={13.5} fontWeight={500}>{line.name} <tspan className={(line.values[steps - 1] ?? 0) === first ? styles.first : styles.dim}>{format(line.values[steps - 1] ?? 0)}</tspan></text>
        </g>
      ))}
    </svg>
  );
}
