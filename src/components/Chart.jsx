import { useState } from 'react';
import { brl } from '../lib/format';

const short = (v) => (Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : v.toLocaleString('pt-BR'));

function ticks(min, max) {
  const raw = (max - min || 1) / 4;
  const unit = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].find((n) => n * unit >= raw) * unit;
  const first = Math.floor(min / step);
  return Array.from({ length: Math.ceil(max / step) - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
}

// Gráfico de colunas e linhas. data: [{ label, ... }]; series: [{ key, name, tone: 'a' | 'b' | 'ink', line }]
export function Chart({ data, series, height = 240, format = brl }) {
  const [hover, setHover] = useState(null);
  const values = data.flatMap((d) => series.map((s) => d[s.key]));
  const min = Math.min(0, ...values);
  const scale = ticks(min, Math.max(0, ...values) || (min ? 0 : 100));
  const [lo, hi] = [scale[0], scale[scale.length - 1]];
  const y = (v) => 100 - ((v - lo) / (hi - lo)) * 100;
  const bars = series.filter((s) => !s.line);
  // Entradas e saídas têm sinais opostos: ficam na mesma coluna, uma para cima e outra para baixo.
  const stacked = bars.length > 1 && data.every((d) => d[bars[0].key] >= 0 && d[bars[1].key] <= 0);
  const w = 0.72 / (stacked ? 1 : bars.length || 1);
  const every = Math.ceil(data.length / 10);
  const point = hover != null ? data[hover] : null;
  return (
    <div className="chart">
      {series.length > 1 && <div className="chart-legend">{series.map((s) => <span key={s.key}><i className={`tone-${s.tone} ${s.line ? 'line' : ''}`} />{s.name}</span>)}</div>}
      <div className="chart-plot" style={{ height }} role="img" aria-label={`Gráfico: ${series.map((s) => s.name).join(', ')}`} onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          setHover(Math.max(0, Math.min(data.length - 1, Math.floor(((e.clientX - box.left) / box.width) * data.length))));
        }}>
        {scale.map((t) => <div key={t} className={`chart-grid ${t === 0 ? 'zero' : ''}`} style={{ top: `${y(t)}%` }}><span>{short(t)}</span></div>)}
        <svg viewBox={`0 0 ${data.length} 100`} preserveAspectRatio="none">
          {hover != null && <rect className="chart-hover" x={hover} y={0} width={1} height={100} />}
          {bars.map((s, k) => data.map((d, i) => (
            <rect key={`${s.key}${i}`} className={`tone-${s.tone}`} x={i + 0.14 + (stacked ? 0 : k * w)} width={w * 0.94}
              y={Math.min(y(d[s.key]), y(0))} height={Math.abs(y(d[s.key]) - y(0))} />
          )))}
          {series.filter((s) => s.line).map((s) => (
            <polyline key={s.key} className={`tone-${s.tone}`} points={data.map((d, i) => `${i + 0.5},${y(d[s.key])}`).join(' ')} />
          ))}
        </svg>
        {point && (
          <div className="chart-tip" style={hover < data.length / 2 ? { left: `${((hover + 1) / data.length) * 100}%` } : { right: `${100 - (hover / data.length) * 100}%` }}>
            <b>{point.label}</b>
            {series.map((s) => <div key={s.key}><i className={`tone-${s.tone} ${s.line ? 'line' : ''}`} />{s.name}<b>{format(s.line ? point[s.key] : Math.abs(point[s.key]))}</b></div>)}
          </div>
        )}
      </div>
      <div className="chart-x">{data.map((d, i) => <span key={i} className={i % (every * 2) ? 'alt' : ''}>{i % every === 0 ? d.label : ''}</span>)}</div>
    </div>
  );
}

// Barras deitadas para comparar nomes longos. rows: [{ label, value }]
export function BarList({ rows, format = brl }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="col">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="row between small"><span>{r.label}</span><b>{format(r.value)}</b></div>
          <div className="progress mt-s"><div style={{ width: `${Math.max(0, (r.value / max) * 100)}%` }} /></div>
        </div>
      ))}
    </div>
  );
}
