import { signIntervals, transitions, type Bounds } from './curves';
import { fmtShort, type Fn } from './numeric';
import { derivative, evaluate, integral, latex, type Polynomial } from './polynomial';

/** Slider range for one constant of integration, plus the stops its demo animation visits. */
export interface ConstantRange {
  min: number;
  max: number;
  step: number;
  start: number;
  answer: number;
  demo: { low: number; high: number; pivot: number; afterLow: number; afterHigh: number };
}

interface Source {
  id: string;
  name: string;
  /** Completes "the …" in the story text. */
  noun: string;
  f: Fn;
  f1: Fn;
  f2: Fn;
  firstIntegral: (c1: number) => Fn;
  secondIntegral: (c1: number, c2: number) => Fn;
  equations: Record<'f' | 'f1' | 'f2' | 'firstIntegral' | 'secondIntegral', string>;
  xBounds: Bounds;
  /** Distance between labelled x ticks, and how to print the nth one. */
  xUnit: number;
  xLabel: (tick: number) => string;
  yMax: number;
  yStep: number;
  constants: readonly [ConstantRange, ConstantRange];
}

function define(source: Source) {
  const direction = signIntervals(source.f1, source.xBounds);
  const concavity = signIntervals(source.f2, source.xBounds);
  return { ...source, direction, concavity, extrema: transitions(direction), inflections: transitions(concavity) };
}

export type FunctionModel = ReturnType<typeof define>;

function polynomialCurves(coefficients: Polynomial) {
  const slope = derivative(coefficients);
  const curvature = derivative(slope);
  const first = (c1: number) => integral(curvature, c1);
  const asFn = (polynomial: Polynomial): Fn => (x) => evaluate(polynomial, x);
  return {
    f: asFn(coefficients),
    f1: asFn(slope),
    f2: asFn(curvature),
    firstIntegral: (c1: number) => asFn(first(c1)),
    secondIntegral: (c1: number, c2: number) => asFn(integral(first(c1), c2)),
    equations: {
      f: 'f(x)=' + latex(coefficients),
      f1: "f'(x)=" + latex(slope),
      f2: "f''(x)=" + latex(curvature),
      firstIntegral: 'F_1(x)=' + latex(first(0)) + '+C_1',
      secondIntegral: 'F_2(x)=' + latex(integral(first(0), 0)) + '+C_1x+C_2',
    },
  };
}

const quintic = define({
  id: 'quintic',
  name: 'Quintic function',
  noun: 'quintic',
  ...polynomialCurves([5, -7, 2, -4, 0, 3]),
  xBounds: [-3, 3],
  xUnit: 1,
  xLabel: (tick) => fmtShort(tick),
  yMax: 18,
  yStep: 3,
  constants: [
    { min: -12, max: 4, step: .5, start: 0, answer: -7, demo: { low: -10, high: 2, pivot: -6, afterLow: 2, afterHigh: -5 } },
    { min: -3, max: 12, step: .5, start: 0, answer: 5, demo: { low: -2, high: 10, pivot: 6, afterLow: 9, afterHigh: 1 } },
  ],
});

// The cubic's C₂ and both sine constants are really 0, so those sliders start
// somewhere else. Otherwise the last chapter would open already solved.
const cubic = define({
  id: 'cubic',
  name: 'Cubic function',
  noun: 'cubic',
  ...polynomialCurves([0, -3, 0, 1]),
  xBounds: [-3, 3],
  xUnit: 1,
  xLabel: (tick) => fmtShort(tick),
  yMax: 9,
  yStep: 1.5,
  constants: [
    { min: -8, max: 4, step: .5, start: 0, answer: -3, demo: { low: -7, high: 3, pivot: -3, afterLow: 2, afterHigh: -5 } },
    { min: -6, max: 6, step: .5, start: 3, answer: 0, demo: { low: -5, high: 5, pivot: 0, afterLow: 4, afterHigh: -3 } },
  ],
});

function piLabel(halfPis: number) {
  const size = Math.abs(halfPis);
  const whole = size % 2 === 0;
  const multiple = whole ? size / 2 : size;
  return `${halfPis < 0 ? '−' : ''}${multiple === 1 ? '' : multiple}π${whole ? '' : '/2'}`;
}

const sine = define({
  id: 'sine',
  name: 'Sine function',
  noun: 'sine curve',
  f: Math.sin,
  f1: Math.cos,
  f2: (x) => -Math.sin(x),
  firstIntegral: (c1) => (x) => Math.cos(x) + c1,
  secondIntegral: (c1, c2) => (x) => Math.sin(x) + c1 * x + c2,
  equations: {
    f: 'f(x)=\\sin(x)',
    f1: "f'(x)=\\cos(x)",
    f2: "f''(x)=-\\sin(x)",
    firstIntegral: 'F_1(x)=\\cos(x)+C_1',
    secondIntegral: 'F_2(x)=\\sin(x)+C_1x+C_2',
  },
  xBounds: [-2 * Math.PI, 2 * Math.PI],
  xUnit: Math.PI / 2,
  xLabel: piLabel,
  yMax: 2,
  yStep: .5,
  // Steps are powers of two so the sliders land on exactly 0.
  constants: [
    { min: -1, max: 1, step: .125, start: .25, answer: 0, demo: { low: -.625, high: .625, pivot: 0, afterLow: .375, afterHigh: -.25 } },
    { min: -1.5, max: 1.5, step: .125, start: -.5, answer: 0, demo: { low: -1, high: 1, pivot: 0, afterLow: .75, afterHigh: -.625 } },
  ],
});

export const functions = [quintic, cubic, sine] as const;
