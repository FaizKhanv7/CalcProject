import katex from 'katex';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { SignChart as SignChartData } from '../math/cases';

/** Render a LaTeX string with KaTeX. */
export function Tex({ children, block, className }: { children: string; block?: boolean; className?: string }) {
  const html = useMemo(
    () => katex.renderToString(children, { displayMode: !!block, throwOnError: false, strict: false }),
    [children, block],
  );
  return (
    <span
      className={`tex ${block ? 'tex--block' : ''} ${className ?? ''}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** Fades content in once it scrolls into view. */
export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`reveal ${shown ? 'is-in' : ''} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

export function SectionHead({
  id,
  kicker,
  title,
  children,
}: {
  id?: string;
  kicker: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Reveal className="section-head">
      <p className="kicker" id={id ? `${id}-kicker` : undefined}>
        {kicker}
      </p>
      <h2>{title}</h2>
      {children && <div className="section-head__lede">{children}</div>}
    </Reveal>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
  accent,
}: {
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  display?: ReactNode;
  accent?: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className="slider" style={{ ['--pct' as string]: `${pct}%`, ['--accent' as string]: accent ?? 'var(--gold)' }}>
      <span className="slider__top">
        <span className="slider__label">{label}</span>
        <span className="slider__value">{display ?? value}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </label>
  );
}

export function Toggle({
  on,
  onChange,
  color,
  children,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  color: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`toggle ${on ? 'is-on' : ''}`}
      style={{ ['--c' as string]: color }}
      aria-pressed={on}
      onClick={() => onChange(!on)}
    >
      <span className="toggle__swatch" />
      {children}
    </button>
  );
}

export function SignChart({ chart }: { chart: SignChartData }) {
  const [left, right] = chart.ends ?? ['-\\infty', '\\infty'];
  return (
    <div className="signchart">
      <div className="signchart__of">
        <span>Sign of</span> <Tex>{chart.of}</Tex>
      </div>
      <div className="signchart__line">
        <div className="signchart__end">
          <Tex>{left}</Tex>
        </div>
        {chart.segments.map((s, i) => (
          <div key={i} className="signchart__cell">
            <div className={`signchart__seg signchart__seg--${s.sign === '+' ? 'pos' : 'neg'}`}>
              <span className="signchart__sign">{s.sign === '+' ? '+' : '−'}</span>
            </div>
            <div className="signchart__meaning">
              <MeaningGlyph meaning={s.meaning} />
              {s.meaning}
            </div>
            {i < chart.breaks.length && (
              <div className="signchart__break">
                <span className="signchart__tick" />
                <Tex>{chart.breaks[i]}</Tex>
              </div>
            )}
          </div>
        ))}
        <div className="signchart__end">
          <Tex>{right}</Tex>
        </div>
      </div>
    </div>
  );
}

function MeaningGlyph({ meaning }: { meaning: string }) {
  const path =
    meaning === 'increasing'
      ? 'M2 12 L14 3'
      : meaning === 'decreasing'
        ? 'M2 3 L14 12'
        : meaning === 'concave up'
          ? 'M2 3 Q8 17 14 3'
          : 'M2 12 Q8 -2 14 12';
  return (
    <svg className="glyph" viewBox="0 0 16 15" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function LensIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="lens-icon">
      <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Legend({ items }: { items: { color: string; label: ReactNode; kind?: 'line' | 'dot' | 'diamond' }[] }) {
  return (
    <ul className="legend">
      {items.map((it, i) => (
        <li key={i}>
          <span className={`legend__mark legend__mark--${it.kind ?? 'line'}`} style={{ ['--c' as string]: it.color }} />
          {it.label}
        </li>
      ))}
    </ul>
  );
}
