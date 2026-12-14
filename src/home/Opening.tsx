import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { cardFrame } from '../components/MiniPlot';
import { visibleSpan } from '../math/curves';
import type { FunctionModel } from '../math/functions';
import { smooth } from '../story/motion';
import { curvePath, Grid, lerp, palette, scales, storyFrame, ticksFor, type Frame } from '../story/plane';
import { clamp } from '../story/timeline';

const growTime = 900;
/** The curve starts to undraw just before the plane stops growing. */
const undrawAt = 760;
const undrawTime = 780;

/**
 * Grows a card's graph until it is the story's graph, then undraws the curve from right to left.
 * The last frame is the empty plane that the story opens on, so swapping to the story doesn't show.
 */
export function Opening({ model, from, onDone }: { model: FunctionModel; from: DOMRect; onDone: () => void }) {
  const overlay = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState(0);
  const [{ width, height }, setSize] = useState({ width: innerWidth, height: innerHeight });

  useLayoutEffect(() => {
    setSize({ width: overlay.current!.clientWidth, height: overlay.current!.clientHeight });
    let start: number | undefined;
    function tick(now: number) {
      start ??= now;
      if (now - start >= undrawAt + undrawTime) {
        onDone();
        return;
      }
      setTime(now - start);
      frame = requestAnimationFrame(tick);
    }
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const t = clamp(time / growTime);
  const grown = t < .5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2;
  const target = storyFrame(width, height);
  const frame: Frame = {
    left: lerp(from.left, target.left, grown),
    right: lerp(from.right, target.right, grown),
    top: lerp(from.top, target.top, grown),
    bottom: lerp(from.bottom, target.bottom, grown),
  };
  const middle = { x: (frame.left + frame.right) / 2, y: (frame.top + frame.bottom) / 2 };
  // Tip the plane toward the side it came from while it is in the air.
  const lift = Math.sin(Math.PI * grown);
  const side = clamp((from.left + from.right) / 2 / width) * 2 - 1;
  const tilt = `perspective(${width}px) rotateX(${(lift * 16).toFixed(2)}deg) rotateY(${(lift * side * -18).toFixed(2)}deg)`;

  const [first, last] = visibleSpan(model.f, model.xBounds, model.yMax);
  const undrawn = smooth(undrawAt, undrawAt + undrawTime, time);
  const end = undrawn ? lerp(last, first, undrawn) : model.xBounds[1];
  const { xAt, yAt } = scales(model, frame);

  return (
    <div className="opening" ref={overlay} aria-hidden="true">
      <div className="opening__backdrop" style={{ opacity: smooth(.1, .75, t) }} />
      <svg viewBox={`0 0 ${width} ${height}`} style={{ transform: tilt, transformOrigin: `${middle.x}px ${middle.y}px` }}>
        <defs>
          <clipPath id="opening-frame">
            <rect x={frame.left - 1} y={frame.top} width={frame.right - frame.left + 2} height={frame.bottom - frame.top} rx={8 * (1 - grown)} />
          </clipPath>
        </defs>
        <g clip-path="url(#opening-frame)">
          <rect className="opening__plane" x={frame.left - 1} y={frame.top} width={frame.right - frame.left + 2} height={frame.bottom - frame.top} />
          <g style={{ opacity: smooth(0, .7, grown) }}><Grid model={model} frame={frame} ticks={ticksFor(model, target)} /></g>
          {grown < 1 && <Grid model={model} frame={frame} ticks={ticksFor(model, cardFrame)} />}
          {undrawn < 1 && <path className="plot__curve" d={curvePath(model.f, model, frame, end)} stroke={palette[0]} />}
          {undrawn > 0 && undrawn < 1 && <circle className="opening__point" cx={xAt(end)} cy={yAt(model.f(end))} r="7" fill={palette[0]} />}
        </g>
      </svg>
    </div>
  );
}
