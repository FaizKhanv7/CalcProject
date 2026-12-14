import type { Bounds } from './curves';
import type { Fn } from './numeric';

export type Point = readonly [x: number, y: number];

const columns = 240;
/** A drawing has to cover this share of the graph before its tilt means anything. */
const minCoverage = .1;
/** Distances below are shares of the graph's height. A hand this steady is never treated as a mistake. */
const steadyHand = .008;
/** Past this typical distance, the drawing has a different shape from the curve. */
const differentShape = .03;

export interface Fit {
  constants: readonly [c1: number, c2: number];
  /** False when no choice of constants gets close to the drawing. */
  alike: boolean;
}

interface Sample {
  x: number;
  /** What is left of the drawing after subtracting the base: C₁x + C₂. */
  rest: number;
  /** Slope of the base. */
  slope: number;
}

const median = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];

/**
 * Read the drawing at evenly spaced x values. That way, drawing slowly, backtracking,
 * or going right to left doesn't give any part extra weight.
 */
function sample(stroke: readonly Point[], base: Fn, [min, max]: Bounds, yMax: number): Sample[] {
  const width = (max - min) / columns;
  const heights = Array.from({ length: columns }, (): number[] => []);
  for (let index = 1; index < stroke.length; index++) {
    const [from, to] = stroke[index - 1][0] <= stroke[index][0]
      ? [stroke[index - 1], stroke[index]] : [stroke[index], stroke[index - 1]];
    const first = Math.max(0, Math.ceil((from[0] - min) / width - .5));
    for (let column = first; column < columns; column++) {
      const x = min + (column + .5) * width;
      if (x >= to[0]) break;
      const y = from[1] + (to[1] - from[1]) * (x - from[0]) / (to[0] - from[0]);
      if (Math.abs(y) <= yMax) heights[column].push(y);
    }
  }
  return heights.flatMap((ys, column) => {
    if (!ys.length) return [];
    const x = min + (column + .5) * width;
    return [{ x, rest: median(ys) - base(x), slope: (base(x + width / 2) - base(x - width / 2)) / width }];
  });
}

/**
 * Find the C₁ and C₂ that bring base(x) + C₁x + C₂ closest to a drawn stroke.
 *
 * Subtracting the base leaves only C₁x + C₂, so this is linear regression: the
 * best line through what is left has slope C₁ and intercept C₂. Two things make
 * it work on real drawings:
 *
 * 1. Distance is measured straight to the curve, not up and down. Where a curve is
 *    steep, a tiny sideways slip is a huge vertical error and would swamp the rest.
 * 2. Stray parts, like a hook where the pen lifted, count for little or nothing.
 *
 * `aspect` is the graph's width divided by its height.
 */
export function fitConstants(stroke: readonly Point[], base: Fn, bounds: Bounds, yMax: number, aspect: number): Fit | null {
  const samples = sample(stroke, base, bounds, yMax);
  if (samples.length < columns * minCoverage) return null;

  const height = yMax * 2;
  const tilt = (bounds[1] - bounds[0]) / aspect / height;
  /** Turns a vertical gap into a distance to the curve, as a share of the graph's height. */
  const closeness = ({ slope }: Sample, c1: number) => 1 / Math.hypot(1, (slope + c1) * tilt) / height;
  const distances = (c1: number, c2: number) => samples.map((point) => Math.abs(point.rest - c1 * point.x - c2) * closeness(point, c1));

  // Try the line through every pair of a few samples and keep the one most of the drawing agrees with.
  let best: readonly [number, number] = [0, 0];
  let bestDistance = Infinity;
  const picks = Array.from({ length: 24 }, (_, index) => samples[Math.round(index / 23 * (samples.length - 1))]);
  picks.forEach((a, index) => {
    for (const b of picks.slice(index + 4)) {
      if (a.x === b.x) continue;
      const c1 = (b.rest - a.rest) / (b.x - a.x);
      const c2 = a.rest - c1 * a.x;
      const distance = median(distances(c1, c2));
      if (distance < bestDistance) [best, bestDistance] = [[c1, c2], distance];
    }
  });

  // Refine with weighted regression. The weights depend on the answer, so repeat until it settles.
  let [c1, c2] = best;
  for (let pass = 0; pass < 30; pass++) {
    const gaps = distances(c1, c2);
    const reach = 7 * Math.max(steadyHand, median([...gaps]));
    let total = 0, sumX = 0, sumY = 0, sumXX = 0, sumXY = 0;
    samples.forEach((point, index) => {
      const trust = Math.max(0, 1 - (gaps[index] / reach) ** 2) ** 2;
      const weight = trust * closeness(point, c1) ** 2;
      total += weight;
      sumX += weight * point.x;
      sumY += weight * point.rest;
      sumXX += weight * point.x ** 2;
      sumXY += weight * point.x * point.rest;
    });
    const spread = total * sumXX - sumX ** 2;
    if (!(spread > 0)) break;
    const next = (total * sumXY - sumX * sumY) / spread;
    const settled = Math.abs(next - c1) < 1e-6;
    c1 = next;
    c2 = (sumY - c1 * sumX) / total;
    if (settled) break;
  }

  const gaps = distances(c1, c2);
  const typical = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
  return { constants: [c1, c2], alike: typical < differentShape };
}
