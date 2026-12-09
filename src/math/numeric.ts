export type Fn = (x: number) => number;

/** Find every sign-change root of g on [a, b] by scanning and bisecting. */
export function findRoots(g: Fn, a: number, b: number, samples = 4000): number[] {
  const roots: number[] = [];
  const h = (b - a) / samples;
  let x0 = a;
  let y0 = g(x0);
  for (let i = 1; i <= samples; i++) {
    const x1 = a + i * h;
    const y1 = g(x1);
    if (y0 === 0) {
      pushUnique(roots, x0);
    } else if (y0 * y1 < 0) {
      let lo = x0;
      let hi = x1;
      for (let k = 0; k < 80; k++) {
        const m = (lo + hi) / 2;
        if (g(lo) * g(m) <= 0) hi = m;
        else lo = m;
      }
      pushUnique(roots, (lo + hi) / 2);
    }
    x0 = x1;
    y0 = y1;
  }
  if (g(b) === 0) pushUnique(roots, b);
  return roots;
}

function pushUnique(arr: number[], v: number) {
  if (!arr.some((r) => Math.abs(r - v) < 1e-7)) arr.push(v);
}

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

/** Signed number for building formulas: "+ 3" / "− 3". */
export function signed(v: number, digits = 2): string {
  const s = fmtShort(Math.abs(v), digits);
  return v < 0 ? `${MINUS} ${s}` : `+ ${s}`;
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Nice tick step (1, 2, 5 × 10^k) for a span and a rough tick count. */
export function niceStep(span: number, target: number): number {
  const raw = span / Math.max(1, target);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  const nice = n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10;
  return nice * mag;
}

/** Label a multiple of π/2 as a compact string. */
export function piLabel(v: number): string {
  const k = Math.round(v / (Math.PI / 2));
  if (k === 0) return '0';
  const sign = k < 0 ? MINUS : '';
  const a = Math.abs(k);
  if (a % 2 === 0) {
    const m = a / 2;
    return `${sign}${m === 1 ? '' : m}π`;
  }
  return `${sign}${a === 1 ? '' : a}π/2`;
}
