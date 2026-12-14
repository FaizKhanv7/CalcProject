import type { Bounds } from './curves';
import type { Fn } from './numeric';

export type Point = readonly [x: number, y: number];

const columns = 240;
/** A drawing has to cover this share of the graph before its tilt means anything. */
const minCoverage = .1;

/**
 * Find the C₁ and C₂ that bring base(x) + C₁x + C₂ closest to a drawn stroke.
 *
 * Subtracting the base leaves only C₁x + C₂, so this is linear regression: the
 * best line through what is left has slope C₁ and intercept C₂.
 *
 * The stroke is read at evenly spaced x values first. That way, drawing slowly,
 * backtracking, or going right to left doesn't give any part extra weight.
 */
export function fitConstants(stroke: readonly Point[], base: Fn, [min, max]: Bounds): [c1: number, c2: number] | null {
  const width = (max - min) / columns;
  const sums = new Float64Array(columns);
  const counts = new Uint32Array(columns);
  for (let index = 1; index < stroke.length; index++) {
    const [from, to] = stroke[index - 1][0] <= stroke[index][0]
      ? [stroke[index - 1], stroke[index]] : [stroke[index], stroke[index - 1]];
    const first = Math.max(0, Math.ceil((from[0] - min) / width - .5));
    for (let column = first; column < columns; column++) {
      const x = min + (column + .5) * width;
      if (x >= to[0]) break;
      sums[column] += from[1] + (to[1] - from[1]) * (x - from[0]) / (to[0] - from[0]);
      counts[column]++;
    }
  }

  const left: Point[] = [];
  counts.forEach((count, column) => {
    if (!count) return;
    const x = min + (column + .5) * width;
    left.push([x, sums[column] / count - base(x)]);
  });
  if (left.length < columns * minCoverage) return null;

  const meanX = left.reduce((sum, [x]) => sum + x, 0) / left.length;
  const meanY = left.reduce((sum, [, y]) => sum + y, 0) / left.length;
  let covariance = 0;
  let variance = 0;
  for (const [x, y] of left) {
    covariance += (x - meanX) * (y - meanY);
    variance += (x - meanX) ** 2;
  }
  const c1 = covariance / variance;
  return [c1, meanY - c1 * meanX];
}
