import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { localeNames, t, useI18n } from '../i18n.js';

const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/** Counts from the previous value to the new one whenever `value` changes. */
export function AnimatedNumber({ value, decimals = 0, duration = 1100, suffix = '' }) {
  const { language } = useI18n();
  const formatter = useMemo(() => new Intl.NumberFormat(localeNames[language] || localeNames.en, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }), [language, decimals]);
  const output = useRef(null);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const v = a + (value - a) * easeOut(t);
      if (output.current) {
        output.current.textContent = `${formatter.format(v)}${suffix}`;
      }
      if (t < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); from.current = value; };
  }, [value, duration, formatter, suffix]);
  return <span ref={output}>{formatter.format(0)}{suffix}</span>;
}

export function ProgressRing({ pct, size = 150, stroke = 12, label = 'overall' }) {
  const { language } = useI18n();
  const gid = `ring-${useId().replace(/:/g, '')}`;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const [shown, setShown] = useState(0);
  useEffect(() => { const t = setTimeout(() => setShown(pct), 80); return () => clearTimeout(t); }, [pct]);
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--accent-secondary)" />
            <stop offset="100%" stopColor="var(--accent-primary)" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--track)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={`url(#${gid})`} strokeWidth={stroke} fill="none"
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (shown / 100) * c}
          transform={`rotate(-90 ${size / 2} ${size / 2})`} className="ring-arc" />
      </svg>
      <div className="ring-label">
        <strong><AnimatedNumber value={Math.round(pct)} suffix="%" /></strong>
        <span>{t(label, language)}</span>
      </div>
    </div>
  );
}

export function Bar({ pct, color, thin }) {
  const [w, setW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setW(pct), 80); return () => clearTimeout(t); }, [pct]);
  return (
    <div className={`bar ${thin ? 'thin' : ''}`}>
      <div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, w))}%`, ...(color ? { background: color } : {}) }} />
    </div>
  );
}

export function StatCard({ icon, value, decimals, suffix, label, hint, accent = 'blue' }) {
  return (
    <div className={`card stat-card accent-${accent}`}>
      <div className="stat-icon"><Icon name={icon} size={26} /></div>
      <div className="stat-body">
        <div className="stat-value"><AnimatedNumber value={value} decimals={decimals} suffix={suffix} /></div>
        <div className="stat-label">{label}</div>
      </div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}

export function SectionTitle({ icon, children, right }) {
  return (
    <div className="section-title">
      <h3>{icon && <Icon name={icon} size={20} className="title-icon" />}{children}</h3>
      {right}
    </div>
  );
}

export function LangBadge({ id, size = 38 }) {
  const map = { html: ['HTML', 'lang-html'], css: ['CSS', 'lang-css'], js: ['JS', 'lang-js'] };
  const [txt, cls] = map[id] || ['?', ''];
  return <span className={`lang-badge ${cls}`} style={{ width: size, height: size }}>{txt}</span>;
}

export const fmtDate = (iso, language = 'en') => {
  if (!iso) return '—';
  const d = new Date(iso);
  const today = new Date();
  const y = new Date(); y.setDate(y.getDate() - 1);
  const locale = localeNames[language] || localeNames.en;
  const time = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false });
  if (d.toDateString() === today.toDateString()) return t('Today, {time}', language, { time });
  if (d.toDateString() === y.toDateString()) return t('Yesterday, {time}', language, { time });
  return `${d.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' })}, ${time}`;
};
