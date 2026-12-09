import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { niceStep, piLabel, fmtShort, type Fn } from '../math/numeric';

export interface Series {
  id: string;
  fn: Fn;
  color: string;
  width?: number;
  dash?: string;
  opacity?: number;
}

export interface GraphPoint {
  x: number;
  y: number;
  kind: 'max' | 'min' | 'inflection' | 'flat' | 'plain';
  color?: string;
  label?: string;
}

export interface Scale {
  sx: (x: number) => number;
  sy: (y: number) => number;
  ix: (px: number) => number;
  iy: (py: number) => number;
  w: number;
  h: number;
  plot: { l: number; r: number; t: number; b: number };
  xDomain: [number, number];
  yDomain: [number, number];
}

interface Props {
  xDomain: [number, number];
  yDomain: [number, number];
  height?: number;
  series: Series[];
  points?: GraphPoint[];
  vLines?: { x: number; color?: string }[];
  marker?: number | null;
  markerSeries?: string[]; // ids of series that get a dot at the marker
  piTicks?: boolean;
  /** Drag behaviour: scrub moves the marker, pan moves the view. */
  mode?: 'scrub' | 'pan' | 'none';
  onPick?: (x: number) => void;
  onView?: (x: [number, number], y: [number, number]) => void;
  shade?: [number, number] | null;
  overlay?: (s: Scale) => ReactNode;
  corner?: ReactNode;
  ariaLabel: string;
  compact?: boolean;
}

export default function Graph({
  xDomain,
  yDomain,
  height = 260,
  series,
  points = [],
  vLines = [],
  marker = null,
  markerSeries,
  piTicks,
  mode = 'none',
  onPick,
  onView,
  shade,
  overlay,
  corner,
  ariaLabel,
  compact,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  const clipId = useId().replace(/:/g, '');

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const cw = entries[0].contentRect.width;
      if (cw > 0) setW(Math.round(cw));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const h = height;
  const plot = { l: compact ? 34 : 44, r: 12, t: 12, b: 26 };
  const pw = Math.max(10, w - plot.l - plot.r);
  const ph = Math.max(10, h - plot.t - plot.b);
  const [x0, x1] = xDomain;
  const [y0, y1] = yDomain;

  const scale: Scale = useMemo(() => {
    const sx = (x: number) => plot.l + ((x - x0) / (x1 - x0)) * pw;
    const sy = (y: number) => plot.t + (1 - (y - y0) / (y1 - y0)) * ph;
    const ix = (px: number) => x0 + ((px - plot.l) / pw) * (x1 - x0);
    const iy = (py: number) => y0 + (1 - (py - plot.t) / ph) * (y1 - y0);
    return { sx, sy, ix, iy, w, h, plot, xDomain, yDomain };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [x0, x1, y0, y1, w, h, pw, ph]);

  const { sx, sy } = scale;

  // ----- ticks -----
  const xTicks = useMemo(() => {
    const out: { v: number; label: string }[] = [];
    if (piTicks) {
      const step = (x1 - x0) / (Math.PI / 2) > 10 ? Math.PI : Math.PI / 2;
      for (let v = Math.ceil(x0 / step) * step; v <= x1 + 1e-9; v += step)
        out.push({ v, label: piLabel(v) });
    } else {
      const step = niceStep(x1 - x0, Math.max(3, Math.floor(pw / 70)));
      for (let v = Math.ceil(x0 / step) * step; v <= x1 + 1e-9; v += step)
        out.push({ v, label: fmtShort(Math.abs(v) < 1e-10 ? 0 : v, 3) });
    }
    return out;
  }, [x0, x1, pw, piTicks]);

  const yTicks = useMemo(() => {
    const out: { v: number; label: string }[] = [];
    const step = niceStep(y1 - y0, Math.max(2, Math.floor(ph / 42)));
    for (let v = Math.ceil(y0 / step) * step; v <= y1 + 1e-9; v += step)
      out.push({ v, label: fmtShort(Math.abs(v) < 1e-10 ? 0 : v, 3) });
    return out;
  }, [y0, y1, ph]);

  // ----- curve paths -----
  const paths = useMemo(() => {
    const n = Math.min(1600, Math.max(200, Math.round(pw * 1.5)));
    const span = y1 - y0;
    const lo = y0 - span * 4;
    const hi = y1 + span * 4;
    return series.map((s) => {
      let d = '';
      let pen = false;
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n;
        const y = s.fn(x);
        if (!Number.isFinite(y)) {
          pen = false;
          continue;
        }
        const yc = Math.min(hi, Math.max(lo, y));
        d += `${pen ? 'L' : 'M'}${sx(x).toFixed(2)},${sy(yc).toFixed(2)}`;
        pen = true;
      }
      return { ...s, d };
    });
  }, [series, x0, x1, y0, y1, pw, sx, sy]);

  // ----- pointer handling -----
  const drag = useRef<{ px: number; py: number; xd: [number, number]; yd: [number, number]; moved: boolean } | null>(
    null,
  );

  const localX = (e: React.PointerEvent) => {
    const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
    return { px: e.clientX - r.left, py: e.clientY - r.top };
  };

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (mode === 'none') return;
    const { px, py } = localX(e);
    drag.current = { px, py, xd: [x0, x1], yd: [y0, y1], moved: false };
    (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
    if (mode === 'scrub' && onPick) onPick(scale.ix(px));
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const st = drag.current;
    if (!st) return;
    const { px, py } = localX(e);
    if (Math.abs(px - st.px) + Math.abs(py - st.py) > 3) st.moved = true;
    if (mode === 'scrub' && onPick) {
      onPick(scale.ix(px));
    } else if (mode === 'pan' && onView) {
      const dx = ((px - st.px) / pw) * (st.xd[1] - st.xd[0]);
      const dy = ((py - st.py) / ph) * (st.yd[1] - st.yd[0]);
      onView([st.xd[0] - dx, st.xd[1] - dx], [st.yd[0] + dy, st.yd[1] + dy]);
    }
  };
  const onUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const st = drag.current;
    drag.current = null;
    if (st && !st.moved && mode === 'pan' && onPick) onPick(scale.ix(localX(e).px));
  };

  const inX = (x: number) => x >= x0 && x <= x1;
  const inY = (y: number) => y >= y0 && y <= y1;

  return (
    <div ref={wrapRef} className={`graph ${mode !== 'none' ? `graph--${mode}` : ''}`}>
      {corner && <div className="graph__corner">{corner}</div>}
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={ariaLabel}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => (drag.current = null)}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={plot.l} y={plot.t} width={pw} height={ph} />
          </clipPath>
        </defs>

        <rect x={plot.l} y={plot.t} width={pw} height={ph} className="graph__bg" />

        {shade && (
          <rect
            x={sx(Math.max(x0, shade[0]))}
            y={plot.t}
            width={Math.max(0, sx(Math.min(x1, shade[1])) - sx(Math.max(x0, shade[0])))}
            height={ph}
            className="graph__shade"
          />
        )}

        {/* grid */}
        <g className="graph__grid">
          {xTicks.map((t) => (
            <line key={`gx${t.v}`} x1={sx(t.v)} x2={sx(t.v)} y1={plot.t} y2={plot.t + ph} />
          ))}
          {yTicks.map((t) => (
            <line key={`gy${t.v}`} x1={plot.l} x2={plot.l + pw} y1={sy(t.v)} y2={sy(t.v)} />
          ))}
        </g>

        {/* axes */}
        <g className="graph__axis">
          {inY(0) && <line x1={plot.l} x2={plot.l + pw} y1={sy(0)} y2={sy(0)} />}
          {inX(0) && <line x1={sx(0)} x2={sx(0)} y1={plot.t} y2={plot.t + ph} />}
        </g>

        {/* tick labels */}
        <g className="graph__ticks">
          {xTicks.map((t) => (
            <text key={`tx${t.v}`} x={sx(t.v)} y={h - 8} textAnchor="middle">
              {t.label}
            </text>
          ))}
          {yTicks.map((t) => (
            <text key={`ty${t.v}`} x={plot.l - 7} y={sy(t.v) + 4} textAnchor="end">
              {t.label}
            </text>
          ))}
        </g>

        <g clipPath={`url(#${clipId})`}>
          {vLines.filter((v) => inX(v.x)).map((v, i) => (
            <line
              key={`v${i}`}
              className="graph__evidence"
              x1={sx(v.x)}
              x2={sx(v.x)}
              y1={plot.t}
              y2={plot.t + ph}
              style={v.color ? { stroke: v.color } : undefined}
            />
          ))}

          {paths.map((p) => (
            <path
              key={p.id}
              d={p.d}
              fill="none"
              stroke={p.color}
              strokeWidth={p.width ?? 2.4}
              strokeDasharray={p.dash}
              strokeOpacity={p.opacity ?? 1}
              strokeLinejoin="round"
              strokeLinecap="round"
              className="graph__curve"
            />
          ))}

          {overlay?.(scale)}

          {marker != null && inX(marker) && (
            <line className="graph__marker" x1={sx(marker)} x2={sx(marker)} y1={plot.t} y2={plot.t + ph} />
          )}

          {points
            .filter((p) => inX(p.x) && inY(p.y))
            .map((p, i) => (
              <PointMark key={`p${i}`} p={p} cx={sx(p.x)} cy={sy(p.y)} />
            ))}

          {marker != null &&
            inX(marker) &&
            paths
              .filter((p) => !markerSeries || markerSeries.includes(p.id))
              .map((p) => {
                const y = p.fn(marker);
                if (!Number.isFinite(y) || !inY(y)) return null;
                return (
                  <circle
                    key={`m${p.id}`}
                    cx={sx(marker)}
                    cy={sy(y)}
                    r={5.5}
                    fill={p.color}
                    className="graph__dot"
                  />
                );
              })}
        </g>

        <rect x={plot.l} y={plot.t} width={pw} height={ph} className="graph__frame" />
      </svg>
    </div>
  );
}

function PointMark({ p, cx, cy }: { p: GraphPoint; cx: number; cy: number }) {
  const color = p.color ?? 'var(--gold)';
  if (p.kind === 'inflection') {
    return (
      <g className="graph__pt">
        <rect
          x={cx - 5}
          y={cy - 5}
          width={10}
          height={10}
          transform={`rotate(45 ${cx} ${cy})`}
          fill="var(--bg-deep)"
          stroke={color}
          strokeWidth={2}
        />
        {p.label && (
          <text x={cx + 9} y={cy - 9} className="graph__ptlabel">
            {p.label}
          </text>
        )}
      </g>
    );
  }
  return (
    <g className="graph__pt">
      <circle cx={cx} cy={cy} r={5.5} fill={color} stroke="var(--bg-deep)" strokeWidth={2} />
      {p.label && (
        <text x={cx + 9} y={p.kind === 'min' ? cy + 16 : cy - 9} className="graph__ptlabel">
          {p.label}
        </text>
      )}
    </g>
  );
}
