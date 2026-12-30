import { useEffect, useMemo, useRef, useState } from 'react';
import { dayKey } from '../store/ProgressContext.jsx';
import { localeNames, useI18n } from '../i18n.js';

const RANGES = [
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: '12m', label: '12 months' },
];

const monthKey = (d) => `${d.getFullYear()}-${d.getMonth()}`;

function buildBuckets(range, state, locale) {
  const now = new Date();
  const buckets = [];
  if (range === '12m') {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({ key: monthKey(d), label: d.toLocaleDateString(locale, { month: 'short' }), full: d.toLocaleDateString(locale, { month: 'long', year: 'numeric' }), lessons: 0, xp: 0 });
    }
  } else {
    const n = range === '7d' ? 7 : 30;
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now); d.setDate(d.getDate() - i);
      buckets.push({
        key: dayKey(d),
        label: n === 7 ? d.toLocaleDateString(locale, { weekday: 'short' }) : d.toLocaleDateString(locale, { month: 'short', day: 'numeric' }),
        full: d.toLocaleDateString(locale, { weekday: 'long', month: 'short', day: 'numeric' }),
        lessons: 0, xp: 0,
      });
    }
  }
  const idx = Object.fromEntries(buckets.map((b, i) => [b.key, i]));
  const keyOf = (iso) => (range === '12m' ? monthKey(new Date(iso)) : dayKey(iso));
  Object.values(state.completedLessons).forEach((iso) => { const i = idx[keyOf(iso)]; if (i !== undefined) buckets[i].lessons++; });
  state.history.forEach((h) => { const i = idx[keyOf(h.date)]; if (i !== undefined) buckets[i].xp += h.xp; });
  return buckets;
}

// Catmull-Rom → cubic Bézier for a smooth line that still passes through every point.
function smoothPath(pts) {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const t = 0.18;
    const c1 = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t];
    const c2 = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t];
    // clamp control points between neighbours so the curve never overshoots (no dips below 0)
    const lo = Math.min(p1[1], p2[1]), hi = Math.max(p1[1], p2[1]);
    c1[1] = Math.min(hi, Math.max(lo, c1[1]));
    c2[1] = Math.min(hi, Math.max(lo, c2[1]));
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

export default function ActivityChart({ state }) {
  const { language, t } = useI18n();
  const locale = localeNames[language] || localeNames.en;
  const [range, setRange] = useState('7d');
  const [hover, setHover] = useState(null);
  const svgRef = useRef(null);
  const boxRef = useRef(null);
  const [width, setWidth] = useState(720);
  // Responsive: the chart is drawn at its real pixel width, so text stays readable on phones.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const data = useMemo(() => buildBuckets(range, state, locale), [range, state, locale]);

  const W = width, H = width < 520 ? 220 : 260, pl = 30, pr = 16, pt = 18, pb = 34;
  const maxVal = Math.max(4, ...data.map((d) => d.lessons));
  const yMax = Math.ceil(maxVal / 2) * 2;
  const x = (i) => pl + (i * (W - pl - pr)) / (data.length - 1);
  const y = (v) => pt + (1 - v / yMax) * (H - pt - pb);
  const pts = data.map((d, i) => [x(i), y(d.lessons)]);
  const line = smoothPath(pts);
  const area = `${line} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const ticks = [0, yMax / 4, yMax / 2, (3 * yMax) / 4, yMax];
  const narrow = W < 520;
  const labelEvery = range === '30d' ? (narrow ? 10 : 5) : range === '12m' && narrow ? 2 : 1;
  const total = data.reduce((a, d) => a + d.lessons, 0);

  const onMove = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.round(((px - pl) / (W - pl - pr)) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };

  const h = hover !== null ? data[hover] : null;

  return (
    <div className="chart-wrap">
      <div className="chart-head">
        <div className="chart-total"><strong>{total}</strong> {t(total === 1 ? 'lesson' : 'lessons')} {t('in the last {range}', { range: t(RANGES.find((r) => r.id === range).label) })}</div>
        <div className="seg" role="tablist">
          {RANGES.map((r) => (
            <button key={r.id} role="tab" aria-selected={range === r.id} className={range === r.id ? 'active' : ''} onClick={() => { setRange(r.id); setHover(null); }}>{t(r.label)}</button>
          ))}
        </div>
      </div>
      <div className="chart-area" ref={boxRef}>
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="chart-svg" onMouseMove={onMove} onMouseLeave={() => setHover(null)}
          role="img" aria-label={t('Lessons completed per {unit}', { unit: t(range === '12m' ? 'month' : 'day') })}>
          <defs>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-secondary)" stopOpacity="0.35" />
              <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--accent-primary)" />
              <stop offset="100%" stopColor="var(--accent-secondary)" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pl} x2={W - pr} y1={y(t)} y2={y(t)} className="grid-line" />
              <text x={pl - 10} y={y(t) + 4} className="axis-text" textAnchor="end">{Number.isInteger(t) ? t : t.toFixed(1)}</text>
            </g>
          ))}
          {data.map((d, i) => (i % labelEvery === 0 || i === data.length - 1) && (
            <text key={d.key} x={x(i)} y={H - 10} className="axis-text" textAnchor="middle">{d.label}</text>
          ))}
          <path d={area} fill="url(#areaGrad)" className="chart-area-path" />
          <path d={line} fill="none" stroke="url(#lineGrad)" strokeWidth="2.5" className="chart-line" />
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pt} y2={y(0)} className="crosshair" />}
          {pts.map(([px, py], i) => (range !== '30d' || i === hover) && (
            <circle key={i} cx={px} cy={py} r={i === hover ? 6.5 : 4.5} className={`chart-dot ${i === hover ? 'active' : ''}`} />
          ))}
          <rect x={pl} y={0} width={W - pl - pr} height={H} fill="transparent" />
        </svg>
        {h && (
          <div className="chart-tip" style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(h.lessons) / H) * 100}%` }}>
            <div className="tip-date">{h.full}</div>
            <div><strong>{h.lessons}</strong> {t(h.lessons === 1 ? 'lesson' : 'lessons')}</div>
            <div className="tip-xp">+{h.xp} XP</div>
          </div>
        )}
      </div>
    </div>
  );
}
