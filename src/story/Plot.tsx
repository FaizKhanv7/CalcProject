import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Tex } from '../components/ui';
import { visibleSpan, type Analysis } from '../math/curves';
import type { Point } from '../math/fit';
import type { FunctionModel } from '../math/functions';
import { fmtShort, type Fn } from '../math/numeric';
import { DoodleGuy, useDoodle } from './Doodle';
import { Grid, isCompact, lerp, palette, scales, storyFrame, ticksFor } from './plane';
import { clamp, drawEnd, type ChapterId } from './timeline';

const featureColors = ['#ff8292', '#62efb0'] as const;
const plotNumber = (value: number) => fmtShort(value, 2);

export function Plot({ model, phase, progress, intro, c1, c2, analysis, doodle, stroke, drawing: sketching, onSketch }: {
  model: FunctionModel; phase: ChapterId; progress: number; intro: number; c1: number; c2: number; analysis: Analysis | null;
  /** Changes to a new number each time the doodle guy is called. Zero sends him away. */
  doodle: number;
  /** The curve drawn by hand in the last chapter. `drawing` is true until the pointer lifts. */
  stroke: readonly Point[]; drawing: boolean; onSketch: (points: readonly Point[], done: boolean) => void;
}) {
  const { f, f1, f2, equations, xBounds, yMax, direction, concavity, extrema, inflections } = model;
  const inside = (y: number) => Math.abs(y) <= yMax;
  const panel = useRef<HTMLDivElement>(null);
  const legend = useRef<HTMLDivElement>(null);
  const [legendBounds, setLegendBounds] = useState({ left: 0, right: 0, top: 0, bottom: 0 });
  const [{ width, height }, setSize] = useState({ width: 700, height: 490 });
  const [hover, setHover] = useState<number | null>(null);
  const compact = isCompact(width);
  const frame = storyFrame(width, height);
  const { left, right, top, bottom } = frame;
  const chartWidth = right - left;
  const chartHeight = bottom - top;
  const { xAt, yAt, xFrom } = scales(model, frame);
  const project = (x: number, y: number) => [xAt(x), yAt(y)] as const;
  const ticks = ticksFor(model, frame);
  const { x: xTicks, y: yTicks } = ticks;
  const xOrigin = xAt(0);
  const yOrigin = yAt(0);

  useEffect(() => {
    const element = panel.current;
    const legendElement = legend.current;
    if (!element || !legendElement) return;
    const observer = new ResizeObserver(() => {
      const { x, y, width, height } = element.getBoundingClientRect();
      const bounds = legendElement.getBoundingClientRect();
      setSize({ width, height });
      setLegendBounds({ left: bounds.left - x, right: bounds.right - x, top: bounds.top - y, bottom: bounds.bottom - y });
    });
    observer.observe(element);
    observer.observe(legendElement);
    return () => observer.disconnect();
  }, []);

  const reconstruction = phase === 'rebuild' || phase === 'constants';
  const integrating = phase === 'integrate' || reconstruction;
  const [builtSlope, builtFunction] = useMemo(() => {
    return [model.firstIntegral(c1), model.secondIntegral(c1, c2)];
  }, [model, c1, c2]);
  const series = [
    { fn: reconstruction ? builtFunction : f, formula: reconstruction ? equations.secondIntegral : equations.f },
    { fn: integrating ? builtSlope : f1, formula: integrating ? equations.firstIntegral : equations.f1 },
    { fn: f2, formula: equations.f2 },
  ];
  const projector = useMemo(() => {
    const count = Math.max(280, Math.ceil(width / 2.5));
    const samples = Array.from({ length: count + 1 }, (_, index) => {
      const x = lerp(xBounds[0], xBounds[1], index / count);
      return { x, label: xAt(x).toFixed(2) };
    });
    return (fn: Fn) => samples.map(({ x, label }, index) =>
      `${index ? 'L' : 'M'}${label} ${yAt(fn(x)).toFixed(2)}`).join('');
  }, [model, width, height]);
  const originalPath = useMemo(() => projector(f), [projector]);
  const derivativePath = useMemo(() => projector(f1), [projector]);
  const curvaturePath = useMemo(() => projector(f2), [projector]);
  const firstIntegralPath = useMemo(() => integrating ? projector(builtSlope) : '', [projector, integrating, builtSlope]);
  const secondIntegralPath = useMemo(() => reconstruction ? projector(builtFunction) : '', [projector, reconstruction, builtFunction]);
  const paths = [reconstruction ? secondIntegralPath : originalPath, integrating ? firstIntegralPath : derivativePath, curvaturePath];
  const reference = phase === 'constants' ? originalPath : '';
  const spans = useMemo(() => [
    phase === 'rebuild' ? builtFunction : f, phase === 'integrate' ? builtSlope : f1, f2,
  ].map((fn) => visibleSpan(fn, xBounds, yMax)), [
    model, phase, phase === 'integrate' ? builtSlope : null, phase === 'rebuild' ? builtFunction : null,
  ]);
  const drawing = phase === 'original' ? 0 : phase === 'slope' || phase === 'integrate' ? 1
    : phase === 'bend' ? 2 : phase === 'rebuild' ? 0 : null;
  const t = phase === 'original' ? intro : phase === 'slope' ? clamp(progress / drawEnd) : progress;
  const sweep = drawing === null ? lerp(spans[0][0], spans[0][1], progress) : lerp(spans[drawing][0], spans[drawing][1], t);
  const active = phase === 'original' ? [0] : phase === 'slope' ? [0, 1] : phase === 'integrate' ? [1, 2] : [0, 1, 2];
  const shown = phase === 'erase' && progress > .997 ? [2] : active;
  const revealed = (index: number) => ({
    start: phase === 'erase' && index !== 2 ? xAt(sweep) : left,
    end: index !== drawing || t === 1 ? right : t > 0 ? xAt(sweep) : left,
  });

  const guide = useDoodle(doodle, () => shown.flatMap((index) => {
    const { fn } = series[index];
    const { start, end } = revealed(index);
    const [first, last] = visibleSpan(fn, xBounds, yMax);
    const from = Math.max(first, xFrom(start));
    const to = Math.min(last, xFrom(end));
    // Skip a curve that scrolling has barely started.
    return to - from < (xBounds[1] - xBounds[0]) * .04 ? [] : [{ index, fn, from, to, share: (to - from) / (last - first) }];
  }), project);
  const running = doodle > 0 && guide?.mode !== 'hop' && guide?.mode !== 'idle';
  /** What scrolling has revealed, cut back to what the doodle guy has drawn so far. */
  const limits = (index: number) => {
    const { start, end } = revealed(index);
    if (!running || !guide) return { start, end };
    const order = guide.stages.findIndex((stage) => stage.index === index);
    if (order === -1 || order < guide.stage) return { start, end };
    return { start, end: order > guide.stage || guide.lead < 0 ? start : guide.lead > 0 ? end : Math.min(end, xAt(guide.x)) };
  };
  const connection = running ? null : (phase === 'slope' && t < 1) || phase === 'rebuild' ? [0, 1] : phase === 'bend' || phase === 'integrate' ? [1, 2] : null;
  const focusY = connection ? series[connection[0]].fn(sweep) : 0;
  const rate = connection ? series[connection[1]].fn(sweep) : 0;
  const tangentReach = xBounds[1] / 10;
  const arrowY = f(sweep);
  const arrowSize = Math.min(94, Math.abs(rate) / yMax * 65);
  const arrowTip = yAt(arrowY) - Math.sign(rate) * arrowSize;
  const overlay = phase === 'notes' && !running ? analysis : null;
  const intervals = overlay === 'direction' ? direction : overlay === 'concavity' ? concavity : [];
  const marks = overlay === 'extrema' ? extrema : overlay === 'inflections' ? inflections : [];
  const cursor = hover === null ? null : xAt(hover);
  const snapped = marks.some((mark) => mark.x === hover);

  const concavityAreas = useMemo(() => (
    overlay !== 'concavity' ? [] : concavity.map(({ left: from, right: to, positive }) => {
      const edge = positive ? top : bottom;
      const points = Array.from({ length: 121 }, (_, index) => {
        const x = lerp(from, to, index / 120);
        return `L${xAt(x)} ${yAt(f(x))}`;
      }).join('');
      return { from, positive, d: `M${xAt(from)} ${edge}${points}L${xAt(to)} ${edge}Z` };
    })
  ), [model, overlay, width, height]);

  const sketchable = phase === 'constants';
  const strokePath = useMemo(() => stroke.map(([x, y], index) =>
    `${index ? 'L' : 'M'}${xAt(x).toFixed(1)} ${yAt(y).toFixed(1)}`).join(''), [model, stroke, width, height]);

  function readStroke(event: PointerEvent & { currentTarget: HTMLDivElement }): Point[] {
    const bounds = event.currentTarget.getBoundingClientRect();
    const moves = event.getCoalescedEvents?.() ?? [];
    return (moves.length ? moves : [event]).map(({ clientX, clientY }) => [
      xFrom(clientX - bounds.left), yMax - (clientY - bounds.top - top) / chartHeight * yMax * 2,
    ]);
  }

  function tracePointer(clientX: number, element: HTMLDivElement) {
    const offset = clientX - element.getBoundingClientRect().left;
    const nearest = marks.reduce<(typeof marks)[number] | undefined>((closest, mark) =>
      !closest || Math.abs(xAt(mark.x) - offset) < Math.abs(xAt(closest.x) - offset) ? mark : closest, undefined);
    let position = offset;
    if (nearest) {
      const landmarkX = xAt(nearest.x);
      const delta = offset - landmarkX;
      const radius = compact ? 14 : 22;
      if (Math.abs(delta) < radius) {
        const t = clamp((Math.abs(delta) - 5) / (radius - 5));
        position = landmarkX + Math.sign(delta) * radius * t * t * (2.25 - 1.25 * t);
      }
    }
    setHover(nearest && position === xAt(nearest.x) ? nearest.x : lerp(...xBounds, clamp((position - left) / chartWidth)));
  }

  return (
    <div ref={panel} className="plot" tabIndex={0} role="region" aria-label="Coordinate graph. Use left and right arrows to inspect values."
      data-sketchable={sketchable}
      onPointerDown={(event) => {
        if (!sketchable || event.button !== 0 || !event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setHover(null);
        onSketch(readStroke(event), false);
      }}
      onPointerMove={(event) => {
        if (sketching) {
          if (event.isPrimary) onSketch([...stroke, ...readStroke(event)], false);
        } else if (event.pointerType === 'mouse') tracePointer(event.clientX, event.currentTarget);
      }}
      onPointerCancel={() => { if (sketching) onSketch(stroke, true); }}
      onPointerLeave={(event) => { if (event.pointerType === 'mouse') setHover(null); }}
      onPointerUp={(event) => {
        if (sketching) {
          if (event.isPrimary) onSketch(stroke, true);
        } else if (!sketchable && event.pointerType !== 'mouse') tracePointer(event.clientX, event.currentTarget);
      }}
      onBlur={() => setHover(null)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setHover(null);
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const step = event.shiftKey ? .5 : .05;
        const forward = event.key === 'ArrowRight';
        setHover((value) => {
          const from = value ?? 0;
          const to = Math.max(xBounds[0], Math.min(xBounds[1], from + (forward ? step : -step)));
          const crossed = (forward ? marks : [...marks].reverse()).find(({ x }) => forward ? x > from && x <= to : x < from && x >= to);
          return crossed?.x ?? to;
        });
      }}>
      <svg className="plot__svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby="plot-title">
        <title id="plot-title">All curves share one coordinate plane centered at zero.{` X is ${model.xLabel(Math.round(xBounds[0] / model.xUnit))} to ${model.xLabel(Math.round(xBounds[1] / model.xUnit))}. Y is −${yMax} to ${yMax}.`}</title>
        <defs>
          <clipPath id="plot-frame"><rect x={left - 1} y={top} width={chartWidth + 2} height={chartHeight} /></clipPath>
          {shown.map((index) => {
            const { start, end } = limits(index);
            return <clipPath key={index} id={`plot-curve-${index}`}><rect x={start - 1} y={top} width={end > start ? end - start + 2 : 0} height={chartHeight} /></clipPath>;
          })}
          {intervals.map(({ left: a, right: b }, index) => (
            <clipPath key={index} id={`plot-analysis-${index}`}><rect x={xAt(a)} y={top} width={xAt(b) - xAt(a) + .35} height={chartHeight} /></clipPath>
          ))}
        </defs>
        <Grid model={model} frame={frame} ticks={ticks} />
        {xTicks.filter((tick) => tick !== 0 && Number.isInteger(tick)).map((tick) => (
          <text key={tick} className="plot__tick" x={xAt(tick * model.xUnit)} y={yOrigin + 19} text-anchor="middle">{model.xLabel(tick)}</text>
        ))}
        {yTicks.filter((tick) => tick !== 0 && (!compact || tick % 2 === 0)).map((tick) => (
          <text key={tick} className="plot__tick" x={xOrigin - 7} y={yAt(tick * model.yStep) + (tick * model.yStep === yMax ? 12 : 4)} text-anchor="end">{plotNumber(tick * model.yStep)}</text>
        ))}
        <text className="plot__tick" x={xOrigin - 7} y={yOrigin + 19} text-anchor="end">0</text>
        <g clip-path="url(#plot-frame)">
          {concavityAreas.map(({ from, positive, d }) => (
            <path key={from} className="plot__concavity-area" data-sign={positive ? 'positive' : 'negative'}
              fill={featureColors[Number(positive)]} d={d} />
          ))}
          {reference && <path className="plot__reference" d={reference} />}
          {[...shown].reverse().map((index) => (
            <path key={index} data-series={index} className="plot__curve" d={paths[index]} stroke={palette[index]}
              opacity={(overlay && index !== 0) || sketching ? .26 : 1} clip-path={`url(#plot-curve-${index})`} />
          ))}
          {sketchable && strokePath && <path className="plot__stroke" d={strokePath} data-drawing={sketching} />}
          {intervals.map(({ positive }, index) => (
            <path key={index} className="plot__curve plot__highlight" d={paths[0]} stroke={featureColors[Number(positive)]}
              clip-path={`url(#plot-analysis-${index})`} data-sign={positive ? 'positive' : 'negative'} />
          ))}
          {marks.map(({ x, positive }) => {
            const markerX = xAt(x);
            const markerY = yAt(f(x));
            const activeMark = hover === x;
            const labelOnLeft = activeMark;
            const minimum = overlay === 'extrema' && positive;
            const labelX = markerX + (labelOnLeft ? -8 : 8);
            const aboveMarker = markerY - 10;
            const maxBehindLegend = overlay === 'extrema' && !minimum
              && labelX >= legendBounds.left - 27 && labelX <= legendBounds.right + 27
              && aboveMarker >= legendBounds.top - 8 && aboveMarker <= legendBounds.bottom + 12;
            const labelY = minimum ? Math.max(yOrigin + 36, markerY + 24)
              : maxBehindLegend ? legendBounds.bottom + 16 : aboveMarker;
            return (
              <g key={x} className="plot__landmark" data-landmark={overlay} data-snapped={activeMark}>
                {maxBehindLegend && !activeMark && (
                  <line x1={markerX} x2={markerX} y1={markerY} y2={labelY - 4} stroke="#ffffff85" stroke-dasharray="2 3" />
                )}
                <circle cx={markerX} cy={markerY} r="5" fill={featureColors[Number(positive)]} />
                <text x={labelX} text-anchor={labelOnLeft ? 'end' : 'start'} y={labelY}>
                  {overlay === 'extrema' ? (minimum ? 'Min' : 'Max') : 'Inflection'}
                </text>
              </g>
            );
          })}
          {connection && (
            <>
              <line className="plot__sweep" x1={xAt(sweep)} x2={xAt(sweep)} y1={top} y2={bottom} />
              <line className="plot__tangent" x1={xAt(sweep - tangentReach)} x2={xAt(sweep + tangentReach)}
                y1={yAt(focusY - rate * tangentReach)} y2={yAt(focusY + rate * tangentReach)} />
              <circle className="plot__point" cx={xAt(sweep)} cy={yAt(rate)} r="4" fill={palette[connection[1]]} />
            </>
          )}
          {phase === 'bend' && !running && arrowSize >= 2 && inside(arrowY) && (
            <path className="plot__arrow" data-direction={rate > 0 ? 'up' : 'down'}
              d={`M${xAt(sweep)} ${yAt(arrowY)}V${arrowTip}m${-Math.min(6, arrowSize / 2)} ${Math.sign(rate) * Math.min(8, arrowSize / 1.5)}l${Math.min(6, arrowSize / 2)} ${-Math.sign(rate) * Math.min(8, arrowSize / 1.5)}l${Math.min(6, arrowSize / 2)} ${Math.sign(rate) * Math.min(8, arrowSize / 1.5)}`} />
          )}
          {cursor !== null && hover !== null && (
            <g className="plot__trace" data-snapped={snapped}>
              <line x1={cursor} x2={cursor} y1={top} y2={bottom} />
              {reference && inside(f(hover)) &&
                <circle cx={cursor} cy={yAt(f(hover))} r="4" fill="#ddd" />}
              {shown.map((index) => {
                const y = series[index].fn(hover);
                const { start, end } = limits(index);
                if (!inside(y) || cursor < start || cursor > end) return null;
                return <circle key={index} cx={cursor} cy={yAt(y)} r="5" fill={palette[index]} />;
              })}
            </g>
          )}
        </g>
        {guide && <DoodleGuy guide={guide} project={project} axisY={yOrigin} width={width} height={height} />}
      </svg>
      {cursor !== null && hover !== null && (
        <span className="trace-coordinate" style={{ left: `${Math.max(38, Math.min(width - 38, cursor))}px` }}>
          x = {fmtShort(hover, 3)}
        </span>
      )}
      <div className="plot-legend" ref={legend} aria-label="Functions and equations">
        {shown.map((index) => (
          <div key={index} className="plot-legend__item" style={{ color: palette[index] }}>
            <span className="plot-legend__swatch" />
            <Tex>{series[index].formula}</Tex>
          </div>
        ))}
        {reference && (
          <div className="plot-legend__item plot-legend__reference">
            <span className="plot-legend__swatch" /><Tex>{equations.f}</Tex>
          </div>
        )}
        {sketchable && strokePath && (
          <div className="plot-legend__item plot-legend__stroke">
            <span className="plot-legend__swatch" />Your drawing
          </div>
        )}
        {intervals.length > 0 && <div className="plot-legend__key"><span>{overlay === 'concavity' ? 'Concave down' : 'Decreasing'}</span><span>{overlay === 'concavity' ? 'Concave up' : 'Increasing'}</span></div>}
      </div>
    </div>
  );
}
