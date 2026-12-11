import { curvature, evaluate, roots, slope, xBounds, type Polynomial } from './quintic';

export type Analysis = 'direction' | 'extrema' | 'concavity' | 'inflections';

function signIntervals(polynomial: Polynomial) {
  const cuts = [xBounds[0], ...roots(polynomial, ...xBounds), xBounds[1]];
  return cuts.slice(0, -1).map((left, index) => {
    const right = cuts[index + 1];
    return { left, right, positive: evaluate(polynomial, (left + right) / 2) > 0 };
  });
}

export const direction = signIntervals(slope);
export const concavity = signIntervals(curvature);

function transitions(intervals: ReturnType<typeof signIntervals>) {
  return intervals.slice(1).flatMap((interval, index) =>
    interval.positive === intervals[index].positive ? [] : [{ x: interval.left, positive: interval.positive }]);
}

export const extrema = transitions(direction);
export const inflections = transitions(concavity);
