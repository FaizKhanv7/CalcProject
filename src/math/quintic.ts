export const xBounds = [-3, 3] as const;
export const yBounds = [-18, 18] as const;

export type Polynomial = readonly number[];
export const quintic = [5, -7, 2, -4, 0, 3] as const;

export function evaluate(coefficients: Polynomial, x: number) {
  return coefficients.reduceRight((value, coefficient) => value * x + coefficient, 0);
}

export function derivative(coefficients: Polynomial) {
  return coefficients.slice(1).map((coefficient, index) => coefficient * (index + 1));
}

export function integral(coefficients: Polynomial, constant: number) {
  return [constant, ...coefficients.map((coefficient, index) => coefficient / (index + 1))];
}

export const slope = derivative(quintic);
export const curvature = derivative(slope);
export const [originalHeight, originalSlope] = quintic;

export function roots(coefficients: Polynomial, min: number, max: number): number[] {
  if (coefficients.length <= 1) return [];
  const fn = (x: number) => evaluate(coefficients, x);
  const points = [min, ...roots(derivative(coefficients), min, max), max];
  const result: number[] = [];
  for (let index = 0; index < points.length; index++) {
    let left = points[index];
    let right = points[index + 1];
    let start = fn(left);
    if (Math.abs(start) < 1e-10) {
      result.push(left);
      continue;
    }
    if (right === undefined || Math.abs(fn(right)) < 1e-10 || start * fn(right) >= 0) continue;
    for (let step = 0; step < 45; step++) {
      const middle = (left + right) / 2;
      const value = fn(middle);
      if (start * value > 0) {
        left = middle;
        start = value;
      } else {
        right = middle;
      }
    }
    result.push((left + right) / 2);
  }
  return result;
}

export function visibleSpan(coefficients: Polynomial): [number, number] {
  const [min, max] = xBounds;
  const crossings = yBounds.flatMap((bound) => {
    const shifted = [...coefficients];
    shifted[0] -= bound;
    return roots(shifted, min, max);
  }).sort((a, b) => a - b);
  const inside = (x: number) => Math.abs(evaluate(coefficients, x)) <= yBounds[1];
  return [inside(min) ? min : crossings[0] ?? min, inside(max) ? max : crossings.at(-1) ?? max];
}

function latex(coefficients: Polynomial) {
  return coefficients.reduceRight((terms, coefficient, exponent) => {
    if (!coefficient) return terms;
    const magnitude = Math.abs(coefficient);
    const sign = coefficient < 0 ? '-' : terms ? '+' : '';
    const monomial = exponent > 1 ? `x^{${exponent}}` : exponent === 1 ? 'x' : '';
    return terms + sign + (magnitude === 1 && exponent ? '' : magnitude) + monomial;
  }, '');
}

export const equations = {
  f: 'f(x)=' + latex(quintic),
  f1: "f'(x)=" + latex(slope),
  f2: "f''(x)=" + latex(curvature),
  firstIntegral: 'F_1(x)=' + latex(integral(curvature, 0)) + '+C_1',
  secondIntegral: 'F_2(x)=' + latex(integral(integral(curvature, 0), 0)) + '+C_1x+C_2',
};
