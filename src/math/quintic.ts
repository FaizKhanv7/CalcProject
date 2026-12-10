export const xBounds = [-1.5, 1.5] as const;
export const originalSlope = -7;
export const originalHeight = 5;

export const firstIntegral = (x: number, c1: number) => 15 * x ** 4 - 12 * x ** 2 + 4 * x + c1;
export const secondIntegral = (x: number, c1: number, c2: number) =>
  3 * x ** 5 - 4 * x ** 3 + 2 * x ** 2 + c1 * x + c2;

export const f = (x: number) => secondIntegral(x, originalSlope, originalHeight);
export const f1 = (x: number) => firstIntegral(x, originalSlope);
export const f2 = (x: number) => 60 * x ** 3 - 24 * x + 4;

export const equations = {
  f: 'f(x)=3x^5-4x^3+2x^2-7x+5',
  f1: "f'(x)=15x^4-12x^2+4x-7",
  f2: "f''(x)=60x^3-24x+4",
  firstIntegral: 'F_1(x)=15x^4-12x^2+4x+C_1',
  secondIntegral: 'F_2(x)=3x^5-4x^3+2x^2+C_1x+C_2',
};
