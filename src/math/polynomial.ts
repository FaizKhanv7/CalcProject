export type Polynomial = readonly number[];

export function evaluate(coefficients: Polynomial, x: number) {
  return coefficients.reduceRight((value, coefficient) => value * x + coefficient, 0);
}

export function derivative(coefficients: Polynomial) {
  return coefficients.slice(1).map((coefficient, index) => coefficient * (index + 1));
}

export function integral(coefficients: Polynomial, constant: number) {
  return [constant, ...coefficients.map((coefficient, index) => coefficient / (index + 1))];
}

/** LaTeX as plain text, such as f(x) = x^3 - 3x. Graphing calculators can read it. */
export function plainText(equation: string) {
  return equation.replace(/\\/g, '').replace(/[{}]/g, '').replace(/=/g, ' = ').replace(/(?<=\S)([+-])/g, ' $1 ').replace(/= +- +/g, '= -');
}

export function latex(coefficients: Polynomial) {
  return coefficients.reduceRight((terms, coefficient, exponent) => {
    if (!coefficient) return terms;
    const magnitude = Math.abs(coefficient);
    const sign = coefficient < 0 ? '-' : terms ? '+' : '';
    const monomial = exponent > 1 ? `x^{${exponent}}` : exponent === 1 ? 'x' : '';
    return terms + sign + (magnitude === 1 && exponent ? '' : magnitude) + monomial;
  }, '');
}
