import { useEffect, useMemo, useRef, useState } from 'react';
import { COLOR } from '../theme';
import { LensIcon } from '../components/ui';

const W = 1600;
const H = 900;
const X0 = -9;
const X1 = 9;
const f = (x: number) => Math.sin(x) + 0.35 * Math.sin(2.2 * x);
const f1 = (x: number) => Math.cos(x) + 0.77 * Math.cos(2.2 * x);
const f2 = (x: number) => -Math.sin(x) - 1.694 * Math.sin(2.2 * x);

function path(fn: (x: number) => number, cy: number, amp: number) {
  let d = '';
  const n = 600;
  for (let i = 0; i <= n; i++) {
    const x = X0 + ((X1 - X0) * i) / n;
    const px = (i / n) * W;
    d += `${i ? 'L' : 'M'}${px.toFixed(1)},${(cy - fn(x) * amp).toFixed(1)}`;
  }
  return d;
}

export default function Hero() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [lens, setLens] = useState({ x: 1180, y: 600 });
  const [touched, setTouched] = useState(false);
  const frame = useRef(0);

  // On narrow screens the art is cropped at the sides, so start the lens where it can be seen.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const scale = Math.max(r.width / W, r.height / H);
    const visibleW = r.width / scale;
    if (visibleW < 1300) setLens({ x: W / 2 + visibleW * 0.22, y: 720 });
  }, []);

  const curves = useMemo(
    () => ({
      f: path(f, 610, 120),
      f1: path(f1, 610, 70),
      f2: path(f2, 610, 42),
    }),
    [],
  );

  const move = (e: React.PointerEvent) => {
    const svg = svgRef.current;
    if (!svg) return;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      setLens({ x: pt.x, y: pt.y });
      setTouched(true);
    });
  };

  const R = 120;

  return (
    <section className="hero" id="top" onPointerMove={move} onPointerDown={move}>
      <svg
        ref={svgRef}
        className="hero__art"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id="hero-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" stroke="rgba(243,235,221,0.05)" strokeWidth="1" />
          </pattern>
          <pattern id="hero-grid-strong" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" stroke="rgba(232,184,74,0.16)" strokeWidth="1" />
          </pattern>
          <clipPath id="hero-lens">
            <circle cx={lens.x} cy={lens.y} r={R} />
          </clipPath>
          <radialGradient id="hero-fade" cx="70%" cy="65%" r="70%">
            <stop offset="0" stopColor="#0b1019" stopOpacity="0" />
            <stop offset="1" stopColor="#0b1019" stopOpacity="0.85" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="url(#hero-grid)" />
        <line x1="0" x2={W} y1="610" y2="610" stroke="rgba(243,235,221,0.12)" />
        <path d={curves.f1} className="hero__curve" stroke={COLOR.f1} strokeOpacity="0.35" />
        <path d={curves.f2} className="hero__curve hero__curve--late" stroke={COLOR.f2} strokeOpacity="0.28" />
        <rect width={W} height={H} fill="url(#hero-fade)" />

        <g clipPath="url(#hero-lens)">
          <rect width={W} height={H} fill="#0d1524" />
          <rect width={W} height={H} fill="url(#hero-grid-strong)" />
          <line x1="0" x2={W} y1="610" y2="610" stroke="rgba(243,235,221,0.3)" />
          <path d={curves.f1} fill="none" stroke={COLOR.f1} strokeOpacity="0.5" strokeWidth="2" />
          <path d={curves.f2} fill="none" stroke={COLOR.f2} strokeOpacity="0.45" strokeWidth="2" />
          <path d={curves.f} fill="none" stroke={COLOR.f} strokeWidth="4.5" strokeLinecap="round" />
        </g>
        <g className="hero__lens" style={{ transform: `translate(${lens.x}px, ${lens.y}px)` }}>
          <circle r={R} fill="none" stroke={COLOR.gold} strokeWidth="5" />
          <circle r={R + 7} fill="none" stroke="rgba(232,184,74,0.25)" strokeWidth="2" />
          <path d={`M${R * 0.72} ${R * 0.72} L${R * 1.25} ${R * 1.25}`} stroke={COLOR.gold} strokeWidth="16" strokeLinecap="round" />
        </g>
      </svg>

      <div className="hero__content wrap">
        <p className="kicker">Case file · AP Calculus AB/BC</p>
        <h1 className="hero__title">
          The Derivative
          <br />
          Detective
        </h1>
        <p className="hero__subtitle">How much can we uncover about a function using only its derivatives?</p>
        <p className="hero__support">
          An interactive investigation into the relationship between functions, first derivatives, and second
          derivatives.
        </p>
        <div className="hero__actions">
          <a href="#mystery" className="btn btn--primary">
            <LensIcon size={18} />
            Start Investigating
          </a>
          <a href="#lab" className="btn btn--ghost">
            Open the Evidence Lab
          </a>
        </div>
      </div>

      <p className={`hero__hint ${touched ? 'is-hidden' : ''}`}>
        <span className="dot dot--f1" /> <span className="dot dot--f2" /> Only the derivatives are visible. Move the lens
        to find the <span className="hero__hint-f">missing function</span>.
      </p>
    </section>
  );
}
