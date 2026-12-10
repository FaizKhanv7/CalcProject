export type Fn = (x: number) => number;

const MINUS = '−';

/** Format a number for display with a real minus sign and no "-0". */
export function fmt(v: number, digits = 3): string {
  if (!Number.isFinite(v)) return '—';
  let s = v.toFixed(digits);
  if (/^-0\.?0*$/.test(s)) s = s.slice(1);
  return s.replace('-', MINUS);
}

/** Like fmt but trims trailing zeros. */
export function fmtShort(v: number, digits = 3): string {
  const s = fmt(v, digits);
  return s.includes('.') ? s.replace(/\.?0+$/, '') : s;
}
