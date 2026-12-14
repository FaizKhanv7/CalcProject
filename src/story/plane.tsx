import type { FunctionModel } from '../math/functions';
import type { Fn } from '../math/numeric';
import { clamp } from './timeline';

export const palette = ['#56aaff', '#bc9bff', '#ffc075'] as const;

/** Where the coordinate plane sits, in pixels. */
export interface Frame { left: number; right: number; top: number; bottom: number }

export const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
export const isCompact = (width: number) => width < 620;

/** The plane's place in the story, with room around it for the outer tick labels. */
export function storyFrame(width: number, height: number): Frame {
  const left = isCompact(width) ? 15 : 28;
  const top = isCompact(width) ? 15 : 25;
  return { left, right: Math.max(left + 1, width - left), top, bottom: Math.max(top + 1, height - top) };
}

export function scales({ xBounds, yMax }: FunctionModel, { left, right, top, bottom }: Frame) {
  return {
    xAt: (x: number) => left + (x - xBounds[0]) / (xBounds[1] - xBounds[0]) * (right - left),
    yAt: (y: number) => top + (yMax - y) / (yMax * 2) * (bottom - top),
    xFrom: (px: number) => lerp(...xBounds, (px - left) / (right - left)),
  };
}

/** Every multiple of step from -limit to limit. */
function ticksTo(limit: number, step: number) {
  const count = Math.round(limit / step);
  return Array.from({ length: count * 2 + 1 }, (_, index) => (index - count) * step);
}

/** Ticks count in multiples of the model's x unit and y step, so whole units stay exact. */
export function ticksFor({ xBounds, xUnit, yMax, yStep }: FunctionModel, { left, right, top, bottom }: Frame) {
  const width = right - left;
  return {
    x: ticksTo(Math.round(xBounds[1] / xUnit), width >= 1000 ? .25 : width >= 530 ? .5 : 1),
    y: ticksTo(yMax / yStep, 1).filter((tick) => bottom - top >= 450 || tick % 2 === 0),
  };
}

export function Grid({ model, frame, ticks }: { model: FunctionModel; frame: Frame; ticks: ReturnType<typeof ticksFor> }) {
  const { xAt, yAt } = scales(model, frame);
  return (
    <g className="plot__grid">
      {ticks.x.map((tick) => <line key={tick} className={tick === 0 ? 'plot__axis' : undefined} x1={xAt(tick * model.xUnit)} x2={xAt(tick * model.xUnit)} y1={frame.top} y2={frame.bottom} />)}
      {ticks.y.map((tick) => <line key={tick} className={tick === 0 ? 'plot__axis' : undefined} x1={frame.left} x2={frame.right} y1={yAt(tick * model.yStep)} y2={yAt(tick * model.yStep)} />)}
    </g>
  );
}

/** A curve as an SVG path, up to the given x. */
export function curvePath(fn: Fn, model: FunctionModel, frame: Frame, to = model.xBounds[1]) {
  const { xAt, yAt } = scales(model, frame);
  const height = frame.bottom - frame.top;
  const from = model.xBounds[0];
  return Array.from({ length: 301 }, (_, index) => {
    const x = lerp(from, to, index / 300);
    // Steep polynomials run far off the plane. Keep those points just outside it.
    const y = lerp(frame.top - height, frame.bottom + height, clamp((yAt(fn(x)) - frame.top + height) / (height * 3)));
    return `${index ? 'L' : 'M'}${xAt(x).toFixed(1)} ${y.toFixed(1)}`;
  }).join('');
}
