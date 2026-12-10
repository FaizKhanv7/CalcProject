import type { TargetedPointerEvent } from 'preact';
import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks';
import { xBounds } from '../math/quintic';
import { fmtShort, type Fn } from '../math/numeric';

export interface Series {
  id: string;
  label: string;
  fn: Fn;
  color: string;
  dash?: string;
}

const yMin = -15;
const yMax = 20;
const [xMin, xMax] = xBounds;
const xTicks = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5];
const yTicks = [-15, -10, -5, 0, 5, 10, 15, 20];
const tooltipHeight = 24;
const tooltipPadding = 6;

export default function Graph({ series, label }: { series: readonly Series[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [x, setX] = useState<number | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  const descriptionId = useId();
  const clipId = useId();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const height = Math.min(430, Math.max(290, Math.round(width * 0.52)));
  const left = 42;
  const right = width - 22;
  const top = 29;
  const bottom = height - 34;
  const plotWidth = Math.max(1, right - left);
  const plotHeight = bottom - top;

  const geometry = useMemo(() => {
    const sx = (v: number) => left + (v - xMin) / (xMax - xMin) * plotWidth;
    const sy = (v: number) => top + (yMax - v) / (yMax - yMin) * plotHeight;
    const paths = series.map((curve) => {
      let path = '';
      const samples = Math.max(260, Math.ceil(plotWidth));
      for (let i = 0; i <= samples; i++) {
        const value = xMin + (xMax - xMin) * i / samples;
        path += (i ? 'L' : 'M') + sx(value).toFixed(2) + ',' + sy(curve.fn(value)).toFixed(2);
      }
      return path;
    });
    return { sx, sy, paths };
  }, [series, plotWidth, plotHeight]);
  const { sx, sy, paths } = geometry;

  const trace = (event: TargetedPointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - box.left) * width / box.width;
    const py = (event.clientY - box.top) * height / box.height;
    setKeyboard(false);
    setX(px >= left && px <= right && py >= top && py <= bottom
      ? xMin + (px - left) * (xMax - xMin) / plotWidth
      : null);
  };

  const values = x === null ? [] : series.map((curve) => ({ ...curve, value: curve.fn(x) }));
  const marker = x === null ? null : sx(x);
  const traceLabelWidth = 86;
  const traceLabelLeft = marker === null ? 0 : Math.max(left, Math.min(right - traceLabelWidth, marker - traceLabelWidth / 2));
  const visible = values
    .filter(({ value }) => value >= yMin && value <= yMax)
    .map((curve) => ({ ...curve, y: sy(curve.value), top: 0 }))
    .sort((a, b) => a.y - b.y);

  // Pack labels from top to bottom, then move the stack back into the plot if needed.
  for (let i = 0; i < visible.length; i++) {
    const minTop = i ? visible[i - 1].top + tooltipHeight + tooltipPadding : top;
    visible[i].top = Math.max(visible[i].y - tooltipHeight - tooltipPadding, minTop);
  }
  for (let i = visible.length - 1; i >= 0; i--) {
    const maxTop = i === visible.length - 1 ? bottom - tooltipHeight : visible[i + 1].top - tooltipHeight - tooltipPadding;
    visible[i].top = Math.min(visible[i].top, maxTop);
  }

  return (
    <div
      ref={ref}
      className="graph"
      role="group"
      aria-label={label}
      aria-describedby={descriptionId}
      tabIndex={0}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) {
          setKeyboard(true);
          setX((current) => current ?? 0);
        }
      }}
      onBlur={() => { setKeyboard(false); setX(null); }}
      onKeyDown={(event) => {
        const key = event.key;
        if (key === 'Escape') { setX(null); return; }
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;
        event.preventDefault();
        const step = event.shiftKey ? 0.25 : 0.025;
        const next = key === 'Home' ? xMin : key === 'End' ? xMax : (x ?? 0) + (key === 'ArrowLeft' ? -step : step);
        setKeyboard(true);
        setX(Math.max(xMin, Math.min(xMax, next)));
      }}
    >
      <p className="sr-only" id={descriptionId}>Use the left and right arrow keys to trace the curves, or tap the graph.</p>
      <div className="sr-only" role="status">
        {keyboard && x !== null && 'x = ' + fmtShort(x, 3) + '. ' + values.map(({ label: name, value }) => name + ' = ' + fmtShort(value, 3)).join('; ')}
      </div>
      <svg
        viewBox={'0 0 ' + width + ' ' + height}
        width={width}
        height={height}
        aria-hidden="true"
        onPointerMove={(event) => { if (event.pointerType !== 'touch') trace(event); }}
        onPointerDown={(event) => { if (event.pointerType === 'touch') trace(event); }}
        onPointerLeave={(event) => { if (event.pointerType !== 'touch') setX(null); }}
      >
        <defs><clipPath id={clipId}><rect x={left} y={top} width={plotWidth} height={plotHeight} /></clipPath></defs>
        <g className="graph__grid">
          {xTicks.map((tick) => <line key={tick} x1={sx(tick)} x2={sx(tick)} y1={top} y2={bottom} className={tick === 0 ? 'axis' : ''} />)}
          {yTicks.map((tick) => <line key={tick} x1={left} x2={right} y1={sy(tick)} y2={sy(tick)} className={tick === 0 ? 'axis' : ''} />)}
        </g>
        <g className="graph__ticks">
          {xTicks.map((tick) => <text key={tick} x={sx(tick)} y={bottom + 20} text-anchor="middle">{fmtShort(tick)}</text>)}
          {yTicks.map((tick) => <text key={tick} x={left - 9} y={sy(tick) + 4} text-anchor="end">{fmtShort(tick)}</text>)}
        </g>
        <g clip-path={'url(#' + clipId + ')'} fill="none" stroke-linecap="round" stroke-linejoin="round">
          {series.map(({ id, color, dash }, i) => (
            <path className="graph__curve" key={id} d={paths[i]} stroke={color} stroke-width={2.5} stroke-dasharray={dash} />
          ))}
          {marker !== null && <line className="graph__cursor" x1={marker} x2={marker} y1={top} y2={bottom} />}
        </g>
        {marker !== null && (
          <g className="graph__labels">
            {visible.map(({ id, y, color, label: name, value, top: labelTop }) => {
              const text = name + '  ' + fmtShort(value, 3);
              const pillWidth = 18 + text.length * 7.5;
              const beside = marker + pillWidth + 12 <= right || marker - pillWidth - 12 < left;
              const pillX = beside ? marker + 10 : marker - pillWidth - 10;
              const connector = beside ? pillX : pillX + pillWidth;
              return (
                <g className="graph__tooltip" key={id}>
                  <line x1={marker} y1={y} x2={connector} y2={labelTop + tooltipHeight / 2} stroke={color} />
                  <circle cx={marker} cy={y} r={4.25} fill={color} />
                  <rect x={pillX} y={labelTop} width={pillWidth} height={tooltipHeight} rx={4} />
                  <text x={pillX + 9} y={labelTop + 16} fill={color}>{text}</text>
                </g>
              );
            })}
            <rect className="graph__trace-value" x={traceLabelLeft} y={1} width={traceLabelWidth} height={24} rx={4} />
            <text x={traceLabelLeft + traceLabelWidth / 2} y={17} text-anchor="middle">{'x = ' + fmtShort(x ?? 0, 3)}</text>
          </g>
        )}
      </svg>
    </div>
  );
}
