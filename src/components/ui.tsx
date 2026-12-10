import katex from 'katex';
import { useMemo } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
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

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: ComponentChildren;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className="slider" style={{ ['--pct' as string]: `${pct}%` }}>
      <span className="slider__top">
        <span className="slider__label">{label}</span>
        <output className="slider__value" aria-hidden="true">{value}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onInput={(e) => onChange(e.currentTarget.valueAsNumber)}
      />
    </label>
  );
}

export function Toggle({
  on,
  onChange,
  color,
  children,
  pattern,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  color: string;
  pattern?: 'dashed' | 'dotted';
  label: string;
  children: ComponentChildren;
}) {
  return (
    <button
      type="button"
      className={`toggle ${on ? 'is-on' : ''}`}
      style={{ ['--c' as string]: color }}
      aria-pressed={on}
      aria-label={label}
      onClick={() => onChange(!on)}
    >
      <span className={pattern ? `curve-key curve-key--${pattern}` : 'curve-key'} aria-hidden="true" />
      {children}
    </button>
  );
}
