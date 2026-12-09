import { useState } from 'react';
import Graph, { type Scale } from '../components/Graph';
import { Legend, Reveal, SectionHead, Slider, Tex } from '../components/ui';
import { fmt, fmtShort, signed } from '../math/numeric';
import { COLOR } from '../theme';

const f = (x: number) => x ** 3 - 3 * x;
const f1 = (x: number) => 3 * x * x - 3;
const f2 = (x: number) => 6 * x;

export default function Fingerprints() {
  const [C, setC] = useState(4);
  const [x0, setX0] = useState(-1.6);
  const g = (x: number) => f(x) + C;

  const cTex = C === 0 ? '' : signed(C, 1).replace('−', '-');

  const overlay = (s: Scale) => {
    const arrows = [-2, 0, 2].map((ax) => {
      const yA = f(ax);
      const yB = g(ax);
      if (Math.abs(C) < 0.15) return null;
      const up = C > 0;
      const tipY = s.sy(yB);
      const head = up ? `M${s.sx(ax) - 5},${tipY + 8} L${s.sx(ax)},${tipY + 1} L${s.sx(ax) + 5},${tipY + 8}` : `M${s.sx(ax) - 5},${tipY - 8} L${s.sx(ax)},${tipY - 1} L${s.sx(ax) + 5},${tipY - 8}`;
      return (
        <g key={ax} className="shift-arrow">
          <line x1={s.sx(ax)} x2={s.sx(ax)} y1={s.sy(yA)} y2={tipY} />
          <path d={head} />
          <text x={s.sx(ax) + 8} y={(s.sy(yA) + tipY) / 2 + 4}>
            {C > 0 ? '+' : '−'}
            {fmtShort(Math.abs(C), 1)}
          </text>
        </g>
      );
    });
    const m = f1(x0);
    const seg = (base: number) => {
      const pxPerX = s.sx(1) - s.sx(0);
      const pxPerY = s.sy(0) - s.sy(1);
      const sp = m * (pxPerY / pxPerX);
      const dx = 60 / Math.sqrt(1 + sp * sp) / pxPerX;
      return (
        <line x1={s.sx(x0 - dx)} y1={s.sy(base - m * dx)} x2={s.sx(x0 + dx)} y2={s.sy(base + m * dx)} className="tangent" />
      );
    };
    return (
      <>
        {arrows}
        {seg(f(x0))}
        {seg(g(x0))}
        <circle cx={s.sx(x0)} cy={s.sy(f(x0))} r={5} fill={COLOR.f} className="graph__dot" />
        <circle cx={s.sx(x0)} cy={s.sy(g(x0))} r={5} fill={COLOR.fAlt} className="graph__dot" />
      </>
    );
  };

  return (
    <section className="section section--feature" id="fingerprints">
      <div className="wrap">
        <SectionHead kicker="05 · The identical fingerprints experiment" title="Two suspects. One set of fingerprints.">
          <p>
            Move the shift constant <Tex>C</Tex>. The original function slides up and down, but watch the derivative
            graphs below: they never move.
          </p>
        </SectionHead>

        <Reveal>
          <div className="fp">
            <div className="fp__main panel">
              <div className="fp__eqs">
                <span style={{ color: COLOR.f }}>
                  <Tex>{'f(x)=x^3-3x'}</Tex>
                </span>
                <span style={{ color: COLOR.fAlt }}>
                  <Tex>{`g(x)=x^3-3x${cTex}`}</Tex>
                </span>
              </div>
              <Graph
                xDomain={[-2.6, 2.6]}
                yDomain={[-10, 12]}
                height={360}
                series={[
                  { id: 'f', fn: f, color: COLOR.f, width: 2.6 },
                  { id: 'g', fn: g, color: COLOR.fAlt, width: 2.6, dash: '1 0' },
                ]}
                overlay={overlay}
                ariaLabel={`f of x equals x cubed minus 3x, and g shifted by ${C}`}
              />
              <Legend
                items={[
                  { color: COLOR.f, label: <Tex>{'f(x)'}</Tex> },
                  { color: COLOR.fAlt, label: <Tex>{'g(x)=f(x)+C'}</Tex> },
                  { color: COLOR.gold, label: 'Tangent lines at the same x: always parallel' },
                ]}
              />
            </div>

            <div className="fp__controls">
              <div className="panel">
                <Slider
                  label={<>Vertical shift C</>}
                  value={C}
                  min={-6}
                  max={6}
                  step={0.1}
                  onChange={(v) => setC(Math.round(v * 10) / 10)}
                  display={<span className="mono">C = {fmtShort(C, 1)}</span>}
                  accent={COLOR.fAlt}
                />
                <div className="fp__presets">
                  <button type="button" className="chip" onClick={() => setC(0)}>
                    C = 0 (Case #2)
                  </button>
                  <button type="button" className="chip" onClick={() => setC(4)}>
                    C = 4 (Case #3)
                  </button>
                </div>
                <Slider
                  label={<>Compare slopes at x</>}
                  value={x0}
                  min={-2.4}
                  max={2.4}
                  step={0.01}
                  onChange={setX0}
                  display={<span className="mono">x = {fmt(x0, 2)}</span>}
                />
              </div>
              <div className="panel diffs">
                <div>
                  <Tex>{'g(x)-f(x)'}</Tex>
                  <span className="mono diffs__v diffs__v--live">{fmt(g(x0) - f(x0), 1)}</span>
                </div>
                <div>
                  <Tex>{"g'(x)-f'(x)"}</Tex>
                  <span className="mono diffs__v">0</span>
                </div>
                <div>
                  <Tex>{"g''(x)-f''(x)"}</Tex>
                  <span className="mono diffs__v">0</span>
                </div>
                <p>
                  At <span className="mono">x = {fmt(x0, 2)}</span> both curves have slope{' '}
                  <span className="mono">{fmt(f1(x0), 2)}</span>.
                </p>
              </div>
            </div>

            <div className="fp__derivs">
              <div className="panel">
                <Graph
                  xDomain={[-2.6, 2.6]}
                  yDomain={[-5, 12]}
                  height={170}
                  compact
                  series={[
                    { id: 'f1', fn: f1, color: COLOR.f1, width: 5, opacity: 0.55 },
                    { id: 'g1', fn: f1, color: COLOR.cream, width: 1.6, dash: '6 6' },
                  ]}
                  marker={x0}
                  markerSeries={['f1']}
                  corner={
                    <span style={{ color: COLOR.f1 }}>
                      <Tex>{"f'(x)=g'(x)=3x^2-3"}</Tex>
                    </span>
                  }
                  ariaLabel="Identical first derivatives"
                />
                <p className="fp__stamp">Identical first derivative</p>
              </div>
              <div className="panel">
                <Graph
                  xDomain={[-2.6, 2.6]}
                  yDomain={[-16, 16]}
                  height={170}
                  compact
                  series={[
                    { id: 'f2', fn: f2, color: COLOR.f2, width: 5, opacity: 0.55 },
                    { id: 'g2', fn: f2, color: COLOR.cream, width: 1.6, dash: '6 6' },
                  ]}
                  marker={x0}
                  markerSeries={['f2']}
                  corner={
                    <span style={{ color: COLOR.f2 }}>
                      <Tex>{"f''(x)=g''(x)=6x"}</Tex>
                    </span>
                  }
                  ariaLabel="Identical second derivatives"
                />
                <p className="fp__stamp">Identical second derivative</p>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal>
          <blockquote className="verdict verdict--wide">
            <span className="verdict__label">Conclusion</span>
            Different functions can have the same derivative. Differentiation removes constant information, meaning the
            original vertical position cannot be recovered from the derivative alone.
          </blockquote>
        </Reveal>
      </div>
    </section>
  );
}
