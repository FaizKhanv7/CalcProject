import { findRoots, type Fn } from './numeric';

export type PointKind = 'max' | 'min' | 'inflection' | 'flat';

export interface KeyPoint {
  x: number;
  y: number;
  kind: PointKind;
  /** Exact/display form of the x coordinate, e.g. "π/2" or "−1.1700". */
  xLabel: string;
  yLabel: string;
}

export interface SignSegment {
  sign: '+' | '-';
  meaning: string;
}

export interface SignChart {
  of: string; // latex for the function whose sign is charted
  breaks: string[]; // labels for boundary x-values (latex)
  segments: SignSegment[]; // breaks.length + 1 segments
  /** Optional closed-interval endpoints instead of ±∞. */
  ends?: [string, string];
}

export interface Finding {
  label: string;
  value: string; // latex
}

export interface CaseFile {
  id: number;
  slug: string;
  title: string;
  tagline: string;
  name: string; // function letter, f or g
  intro: string;
  f: Fn;
  f1: Fn;
  f2: Fn;
  tex: { f: string; f1: string; f2: string };
  xDomain: [number, number];
  yDomains: [[number, number], [number, number], [number, number]];
  /** Interval over which points are analysed. */
  analysis: [number, number];
  piTicks?: boolean;
  keyPoints: KeyPoint[];
  findings: Finding[];
  firstChart: SignChart;
  secondChart: SignChart;
}

const PI = Math.PI;

function classify(f: Fn, f1: Fn, f2: Fn, a: number, b: number, interior = true) {
  const eps = 1e-4;
  const crit = findRoots(f1, a, b).filter((x) => !interior || (x > a + 1e-9 && x < b - 1e-9));
  const infl = findRoots(f2, a, b).filter((x) => !interior || (x > a + 1e-9 && x < b - 1e-9));
  const pts: { x: number; y: number; kind: PointKind }[] = [];
  for (const x of crit) {
    const l = f1(x - eps);
    const r = f1(x + eps);
    const kind: PointKind = l > 0 && r < 0 ? 'max' : l < 0 && r > 0 ? 'min' : 'flat';
    pts.push({ x, y: f(x), kind });
  }
  for (const x of infl) {
    if (f2(x - eps) * f2(x + eps) < 0) pts.push({ x, y: f(x), kind: 'inflection' });
  }
  return pts.sort((p, q) => p.x - q.x);
}

const d4 = (v: number) => (Math.abs(v) < 5e-5 ? '0' : v.toFixed(4));

// ---------- Case 1 ----------
const c1f: Fn = (x) => 3 * x ** 5 - 4 * x ** 3 + 2 * x ** 2 - 7 * x + 5;
const c1f1: Fn = (x) => 15 * x ** 4 - 12 * x ** 2 + 4 * x - 7;
const c1f2: Fn = (x) => 60 * x ** 3 - 24 * x + 4;
const c1pts = classify(c1f, c1f1, c1f2, -3, 3);
const c1max = c1pts.find((p) => p.kind === 'max')!;
const c1min = c1pts.find((p) => p.kind === 'min')!;
const c1inf = c1pts.filter((p) => p.kind === 'inflection');

export const case1Numbers = { max: c1max, min: c1min, infl: c1inf };

// ---------- Cases 2 & 3 ----------
const cubic1: Fn = (x) => 3 * x * x - 3;
const cubic2: Fn = (x) => 6 * x;

const stdCubicFindings = (shift: number): Finding[] => [
  { label: 'Increasing', value: '(-\\infty,-1)\\cup(1,\\infty)' },
  { label: 'Decreasing', value: '(-1,1)' },
  { label: 'Local maximum', value: `(-1,\\ ${2 + shift})` },
  { label: 'Local minimum', value: `(1,\\ ${-2 + shift})` },
  { label: 'Concave up', value: '(0,\\infty)' },
  { label: 'Concave down', value: '(-\\infty,0)' },
  { label: 'Inflection point', value: `(0,\\ ${shift})` },
];

const cubicFirst = (name: string): SignChart => ({
  of: `${name}'(x)=3(x+1)(x-1)`,
  breaks: ['-1', '1'],
  segments: [
    { sign: '+', meaning: 'increasing' },
    { sign: '-', meaning: 'decreasing' },
    { sign: '+', meaning: 'increasing' },
  ],
});
const cubicSecond = (name: string): SignChart => ({
  of: `${name}''(x)=6x`,
  breaks: ['0'],
  segments: [
    { sign: '-', meaning: 'concave down' },
    { sign: '+', meaning: 'concave up' },
  ],
});

const cubicPoints = (shift: number): KeyPoint[] => [
  { x: -1, y: 2 + shift, kind: 'max', xLabel: '-1', yLabel: `${2 + shift}` },
  { x: 0, y: shift, kind: 'inflection', xLabel: '0', yLabel: `${shift}` },
  { x: 1, y: -2 + shift, kind: 'min', xLabel: '1', yLabel: `${-2 + shift}` },
];

// ---------- Case list ----------
export const CASES: CaseFile[] = [
  {
    id: 1,
    slug: 'original-suspect',
    title: 'The Original Suspect',
    tagline: 'A quintic with a hidden peak and three changes of concavity.',
    name: 'f',
    intro:
      'Our first suspect is a fifth-degree polynomial. Its derivatives don’t factor nicely, so some of the evidence can only be pinned down numerically. That’s normal for real investigations.',
    f: c1f,
    f1: c1f1,
    f2: c1f2,
    tex: {
      f: 'f(x)=3x^5-4x^3+2x^2-7x+5',
      f1: "f'(x)=15x^4-12x^2+4x-7",
      f2: "f''(x)=60x^3-24x+4",
    },
    xDomain: [-2, 1.75],
    yDomains: [
      [-12, 22],
      [-18, 32],
      [-24, 24],
    ],
    analysis: [-3, 3],
    keyPoints: c1pts.map((p) => ({
      ...p,
      xLabel: p.kind === 'min' ? '1' : `\\approx ${d4(p.x)}`,
      yLabel: p.kind === 'min' ? '-1' : `\\approx ${d4(p.y)}`,
    })),
    findings: [
      { label: 'Critical points', value: `x\\approx ${d4(c1max.x)},\\quad x=1` },
      { label: 'Increasing', value: `(-\\infty,\\ ${d4(c1max.x)})\\cup(1,\\infty)` },
      { label: 'Decreasing', value: `(${d4(c1max.x)},\\ 1)` },
      { label: 'Local maximum', value: `\\approx(${d4(c1max.x)},\\ ${d4(c1max.y)})` },
      { label: 'Local minimum', value: '(1,\\ -1)' },
      {
        label: 'Concave up',
        value: `(${d4(c1inf[0].x)},\\ ${d4(c1inf[1].x)})\\cup(${d4(c1inf[2].x)},\\ \\infty)`,
      },
      {
        label: 'Concave down',
        value: `(-\\infty,\\ ${d4(c1inf[0].x)})\\cup(${d4(c1inf[1].x)},\\ ${d4(c1inf[2].x)})`,
      },
      {
        label: 'Inflection points',
        value: `\\begin{array}{l}${c1inf.map((p) => `\\approx(${d4(p.x)},\\ ${d4(p.y)})`).join('\\\\')}\\end{array}`,
      },
    ],
    firstChart: {
      of: "f'(x)=(x-1)(15x^3+15x^2+3x+7)",
      breaks: [`${d4(c1max.x)}`, '1'],
      segments: [
        { sign: '+', meaning: 'increasing' },
        { sign: '-', meaning: 'decreasing' },
        { sign: '+', meaning: 'increasing' },
      ],
    },
    secondChart: {
      of: "f''(x)=4(15x^3-6x+1)",
      breaks: c1inf.map((p) => d4(p.x)),
      segments: [
        { sign: '-', meaning: 'concave down' },
        { sign: '+', meaning: 'concave up' },
        { sign: '-', meaning: 'concave down' },
        { sign: '+', meaning: 'concave up' },
      ],
    },
  },
  {
    id: 2,
    slug: 'cubic-curve',
    title: 'The Cubic Curve',
    tagline: 'A clean cubic where every clue can be solved exactly.',
    name: 'f',
    intro:
      'This cubic is the textbook witness: its derivatives factor cleanly, so every critical point and inflection point can be found by hand.',
    f: (x) => x ** 3 - 3 * x,
    f1: cubic1,
    f2: cubic2,
    tex: { f: 'f(x)=x^3-3x', f1: "f'(x)=3x^2-3", f2: "f''(x)=6x" },
    xDomain: [-2.6, 2.6],
    yDomains: [
      [-4.5, 4.5],
      [-4.5, 10],
      [-13, 13],
    ],
    analysis: [-3, 3],
    keyPoints: cubicPoints(0),
    findings: stdCubicFindings(0),
    firstChart: cubicFirst('f'),
    secondChart: cubicSecond('f'),
  },
  {
    id: 3,
    slug: 'identical-fingerprint',
    title: 'The Identical Fingerprint',
    tagline: 'A new suspect whose derivatives match Case #2 exactly.',
    name: 'g',
    intro:
      'This suspect left behind exactly the same derivative evidence as Case #2. Same slopes, same concavity, same critical x-values. And yet it is a different function.',
    f: (x) => x ** 3 - 3 * x + 4,
    f1: cubic1,
    f2: cubic2,
    tex: { f: 'g(x)=x^3-3x+4', f1: "g'(x)=3x^2-3", f2: "g''(x)=6x" },
    xDomain: [-2.6, 2.6],
    yDomains: [
      [-0.5, 8.5],
      [-4.5, 10],
      [-13, 13],
    ],
    analysis: [-3, 3],
    keyPoints: cubicPoints(4),
    findings: stdCubicFindings(4),
    firstChart: cubicFirst('g'),
    secondChart: cubicSecond('g'),
  },
  {
    id: 4,
    slug: 'periodic-suspect',
    title: 'The Periodic Suspect',
    tagline: 'A wave that repeats its pattern forever. We study one full cycle.',
    name: 'f',
    intro:
      'Sine never settles down: its slope and concavity cycle forever. We restrict the investigation to one full period, the interval [0, 2π].',
    f: Math.sin,
    f1: Math.cos,
    f2: (x) => -Math.sin(x),
    tex: { f: 'f(x)=\\sin x', f1: "f'(x)=\\cos x", f2: "f''(x)=-\\sin x" },
    xDomain: [-0.35, 2 * PI + 0.35],
    yDomains: [
      [-1.6, 1.6],
      [-1.6, 1.6],
      [-1.6, 1.6],
    ],
    analysis: [0, 2 * PI],
    piTicks: true,
    keyPoints: [
      { x: PI / 2, y: 1, kind: 'max', xLabel: '\\tfrac{\\pi}{2}', yLabel: '1' },
      { x: PI, y: 0, kind: 'inflection', xLabel: '\\pi', yLabel: '0' },
      { x: (3 * PI) / 2, y: -1, kind: 'min', xLabel: '\\tfrac{3\\pi}{2}', yLabel: '-1' },
    ],
    findings: [
      { label: 'Increasing', value: '(0,\\tfrac{\\pi}{2})\\cup(\\tfrac{3\\pi}{2},2\\pi)' },
      { label: 'Decreasing', value: '(\\tfrac{\\pi}{2},\\tfrac{3\\pi}{2})' },
      { label: 'Local maximum', value: '(\\tfrac{\\pi}{2},\\ 1)' },
      { label: 'Local minimum', value: '(\\tfrac{3\\pi}{2},\\ -1)' },
      { label: 'Concave up', value: '(\\pi,\\ 2\\pi)' },
      { label: 'Concave down', value: '(0,\\ \\pi)' },
      { label: 'Interior inflection point', value: '(\\pi,\\ 0)' },
    ],
    firstChart: {
      of: "f'(x)=\\cos x",
      breaks: ['\\tfrac{\\pi}{2}', '\\tfrac{3\\pi}{2}'],
      ends: ['0', '2\\pi'],
      segments: [
        { sign: '+', meaning: 'increasing' },
        { sign: '-', meaning: 'decreasing' },
        { sign: '+', meaning: 'increasing' },
      ],
    },
    secondChart: {
      of: "f''(x)=-\\sin x",
      breaks: ['\\pi'],
      ends: ['0', '2\\pi'],
      segments: [
        { sign: '-', meaning: 'concave down' },
        { sign: '+', meaning: 'concave up' },
      ],
    },
  },
];

export const KIND_LABEL: Record<PointKind, string> = {
  max: 'Local maximum',
  min: 'Local minimum',
  inflection: 'Inflection point',
  flat: 'Horizontal tangent',
};
