import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { CopyButton } from '../components/CopyButton';
import { Tex } from '../components/ui';
import { visibleSpan, type Analysis } from '../math/curves';
import type { Point } from '../math/fit';
import type { FunctionModel } from '../math/functions';
import { fmtShort, type Fn } from '../math/numeric';
import { plainText } from '../math/polynomial';
import { DoodleGuy, doodleCorner, doodlePlace, hasLeft, RestingDoodle, useDoodle, type Place } from './Doodle';
import { smooth } from './motion';
import { Grid, lerp, palette, scales, storyFrame, ticksFor } from './plane';
import { clamp, drawEnd, type ChapterId } from './timeline';

const featureColors = ['#ff8292', '#62efb0'] as const;
const plotNumber = (value: number) => fmtShort(value, 2);

export function Plot({ model, phase, progress, intro, c1, c2, analysis, doodle, onDoodleDone, stroke, drawing: sketching, onSketch }: {
  model: FunctionModel; phase: ChapterId; progress: number; intro: number; c1: number; c2: number; analysis: Analysis | null;
  /** Changes to a new number each time the doodle guy is called. Zero sends him away. */
  doodle: number; onDoodleDone: () => void;
  /** The curve drawn by hand in the last chapter. `drawing` is true until the pointer lifts. */
  stroke: readonly Point[]; drawing: boolean; onSketch: (points: readonly Point[], done: boolean) => void;
}) {
  const { f, f1, f2, equations, xBounds, yMax, direction, concavity, extrema, inflections } = model;
  const panel = useRef<HTMLDivElement>(null);
  const legend = useRef<HTMLDivElement>(null);
  const [legendBounds, setLegendBounds] = useState({ left: 0, right: 0, top: 0, bottom: 0 });
  const [{ width, height }, setSize] = useState({ width: 700, height: 490 });
  const doodleAt = useRef<Place | null>(null);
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
    // A steep line is wider than its point. Stop just behind the dot, then cover the rest at the very end.
    end: index !== drawing || t === 1 ? right : t > 0 ? xAt(sweep) - 2.5 + 6.5 * smooth(.985, 1, t) : left,
  });

  // Each new curve in the integral section comes from the one before it, starting with f″.
  const order = integrating ? [...shown].reverse() : shown;
  const guide = useDoodle(doodle, () => order.flatMap((index) => {
    const { fn } = series[index];
    const { start, end } = revealed(index);
    const [first, last] = visibleSpan(fn, xBounds, yMax);
    const from = Math.max(first, xFrom(start));
    const to = Math.min(last, xFrom(end));
    return to > from ? [{ index, fn, from, to, share: (to - from) / (last - first) }] : [];
  }), project, onDoodleDone);
  const running = guide !== null;
  const reference = phase === 'constants' && !running ? originalPath : '';
  const corner = doodleCorner(width, height, left, bottom);
  if (guide) doodleAt.current = hasLeft(guide) ? null : doodlePlace(guide, project, corner);
  /** What scrolling has revealed, cut back to what the doodle guy has drawn so far. */
  const limits = (index: number) => {
    const { start, end } = revealed(index);
    if (!guide) return { start, end };
    const order = guide.stages.findIndex((stage) => stage.index === index);
    if (order === -1 || order < guide.stage) return { start, end };
    return { start, end: order > guide.stage || guide.lead < 0 ? start : guide.lead > 0 ? end : Math.min(end, xAt(guide.x)) };
  };
  const connection = running ? null : (phase === 'slope' && t < 1) || phase === 'rebuild' ? [0, 1] : phase === 'bend' || phase === 'integrate' ? [1, 2] : null;
  const focusY = connection ? series[connection[0]].fn(sweep) : 0;
  const rate = connection ? series[connection[1]].fn(sweep) : 0;
  const tangentReach = xBounds[1] / 10;
  // The tangent fades at both ends of the scroll instead of switching on and off.
  const guideOpacity = smooth(0, .06, t) * (1 - smooth(.86, 1, t));
  const overlay = phase === 'notes' && !running ? analysis : null;
  const intervals = overlay === 'direction' ? direction : overlay === 'concavity' ? concavity : [];
  const marks = overlay === 'extrema' ? extrema : overlay === 'inflections' ? inflections : [];
  /** Only the curves in use stay bright. */
  const focus = phase === 'bend' || phase === 'integrate' ? [1, 2] : phase === 'rebuild' ? [0, 1] : phase === 'constants' || overlay ? [0] : shown;
  const dimmed = (index: number) => !running && (sketching || !focus.includes(index));
  const erased = phase === 'erase' ? smooth(.45, .95, progress) : 0;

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

  // A label, not an SVG title, because browsers show titles as tooltips.
  const plotLabel = `All curves share one coordinate plane centered at zero. X is ${model.xLabel(Math.round(xBounds[0] / model.xUnit))} to ${model.xLabel(Math.round(xBounds[1] / model.xUnit))}. Y is −${yMax} to ${yMax}.`;

  return (
    <div ref={panel} className="plot" role="region" aria-label="Coordinate graph"
      data-sketchable={sketchable}
      onPointerDown={(event) => {
        if (!sketchable || event.button !== 0 || !event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        onSketch(readStroke(event), false);
      }}
      onPointerMove={(event) => { if (sketching && event.isPrimary) onSketch([...stroke, ...readStroke(event)], false); }}
      onPointerCancel={() => { if (sketching) onSketch(stroke, true); }}
      onPointerUp={(event) => { if (sketching && event.isPrimary) onSketch(stroke, true); }}>
      <svg className="plot__svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={plotLabel}>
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
        {yTicks.filter((tick) => tick !== 0 && tick % 2 === 0).map((tick) => (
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
              opacity={dimmed(index) ? .2 : 1} clip-path={`url(#plot-curve-${index})`} />
          ))}
          {sketchable && !running && strokePath && <path className="plot__stroke" d={strokePath} data-drawing={sketching} />}
          {intervals.map(({ positive }, index) => (
            <path key={index} className="plot__curve plot__highlight" d={paths[0]} stroke={featureColors[Number(positive)]}
              clip-path={`url(#plot-analysis-${index})`} data-sign={positive ? 'positive' : 'negative'} />
          ))}
          {marks.map(({ x, positive }) => {
            const markerX = xAt(x);
            const markerY = yAt(f(x));
            const minimum = overlay === 'extrema' && positive;
            const labelX = markerX + 8;
            const aboveMarker = markerY - 10;
            const maxBehindLegend = overlay === 'extrema' && !minimum
              && labelX >= legendBounds.left - 27 && labelX <= legendBounds.right + 27
              && aboveMarker >= legendBounds.top - 8 && aboveMarker <= legendBounds.bottom + 12;
            const labelY = minimum ? Math.max(yOrigin + 36, markerY + 24)
              : maxBehindLegend ? legendBounds.bottom + 16 : aboveMarker;
            return (
              <g key={x} className="plot__landmark" data-landmark={overlay}>
                {maxBehindLegend && (
                  <line x1={markerX} x2={markerX} y1={markerY} y2={labelY - 4} stroke="#ffffff85" stroke-dasharray="2 3" />
                )}
                <circle cx={markerX} cy={markerY} r="5" fill={featureColors[Number(positive)]} />
                <text x={labelX} y={labelY}>
                  {overlay === 'extrema' ? (minimum ? 'Min' : 'Max') : 'Inflection'}
                </text>
              </g>
            );
          })}
          {connection && (
            <>
              <line className="plot__tangent" opacity={guideOpacity} x1={xAt(sweep - tangentReach)} x2={xAt(sweep + tangentReach)}
                y1={yAt(focusY - rate * tangentReach)} y2={yAt(focusY + rate * tangentReach)} />
              <circle className="plot__point" cx={xAt(sweep)} cy={yAt(rate)} r="4" fill={palette[connection[1]]} opacity={1 - smooth(.97, 1, t)} />
            </>
          )}
        </g>
        {guide
          ? <DoodleGuy place={doodleAt.current ?? doodlePlace(guide, project, corner)} scale={corner.scale} mode={guide.mode} frame={guide.frame} />
          : width > 0 && <RestingDoodle from={doodleAt.current} corner={corner} />}
      </svg>
      <div className="plot-legend" ref={legend} role="group" aria-label="Functions and equations" onPointerDown={(event) => event.stopPropagation()}>
        {order.map((index) => (
          <div key={index} className="plot-legend__item" data-dimmed={dimmed(index)}
            style={{ color: palette[index], ...(erased && index !== 2 && { opacity: 1 - erased, height: `${(1 - erased) * 1.7}em` }) }}>
            <span className="plot-legend__swatch" />
            <Tex>{series[index].formula}</Tex>
            <CopyButton text={plainText(series[index].formula)} label={`Copy ${plainText(series[index].formula).split(' = ')[0]}`} />
          </div>
        ))}
        {reference && (
          <div className="plot-legend__item plot-legend__reference">
            <span className="plot-legend__swatch" />Original
            <CopyButton text={plainText(equations.f)} label="Copy the original function" />
          </div>
        )}
        {intervals.length > 0 && <div className="plot-legend__key"><span>{overlay === 'concavity' ? 'Concave down' : 'Decreasing'}</span><span>{overlay === 'concavity' ? 'Concave up' : 'Increasing'}</span></div>}
      </div>
    </div>
  );
}
