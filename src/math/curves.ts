import type { Fn } from './numeric';

export type Analysis = 'direction' | 'extrema' | 'concavity' | 'inflections';
export type Bounds = readonly [number, number];

const scanSteps = 1200;

/** Find every x strictly between the bounds where fn changes sign. */
export function signChanges(fn: Fn, [min, max]: Bounds): number[] {
  const result: number[] = [];
  let left = min;
  let sign = Math.sign(fn(min));
  for (let step = 1; step <= scanSteps; step++) {
    const x = min + (max - min) * step / scanSteps;
    const next = Math.sign(fn(x));
    if (!next) continue;
    if (sign && next !== sign) {
      let low = left;
      let high = x;
      for (let pass = 0; pass < 45; pass++) {
        const middle = (low + high) / 2;
        if (Math.sign(fn(middle)) === sign) low = middle;
        else high = middle;
      }
      result.push((low + high) / 2);
    }
    sign = next;
    left = x;
  }
  return result;
}

export function signIntervals(fn: Fn, bounds: Bounds) {
  const cuts = [bounds[0], ...signChanges(fn, bounds), bounds[1]];
  return cuts.slice(0, -1).map((left, index) => {
    const right = cuts[index + 1];
    return { left, right, positive: fn((left + right) / 2) > 0 };
  });
}

export function transitions(intervals: ReturnType<typeof signIntervals>) {
  return intervals.slice(1).map(({ left, positive }) => ({ x: left, positive }));
}

/** The x range over which a curve stays on the visible part of the plane. */
export function visibleSpan(fn: Fn, xBounds: Bounds, yMax: number): [number, number] {
  const [min, max] = xBounds;
  const crossings = [-yMax, yMax]
    .flatMap((bound) => signChanges((x) => fn(x) - bound, xBounds))
    .sort((a, b) => a - b);
  const inside = (x: number) => Math.abs(fn(x)) <= yMax;
  return [inside(min) ? min : crossings[0] ?? min, inside(max) ? max : crossings.at(-1) ?? max];
}
