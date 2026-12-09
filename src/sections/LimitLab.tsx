import { useEffect, useRef, useState } from 'react';
import Graph, { type Scale } from '../components/Graph';
import { Legend, Reveal, SectionHead, Slider, Tex } from '../components/ui';
import { fmt } from '../math/numeric';
import { COLOR } from '../theme';

const f = (x: number) => x * x;
const HMIN = 0.001;

/** h slider runs on a log scale so the approach to zero is visible. */
const toSlider = (h: number) => Math.log10(Math.abs(h));
const fromSlider = (s: number) => Math.pow(10, s);

const tx = (v: number, d = 3) => fmt(v, d).replace('\u2212', '-');

export default function LimitLab() {
  const [a, setA] = useState(1);
  const [hAbs, setHAbs] = useState(1.5);
  const [side, setSide] = useState<1 | -1>(1);
  const [playing, setPlaying] = useState(false);
  const raf = useRef(0);

  const h = side * hAbs;
  const secant = (f(a + h) - f(a)) / h;
  const tangent = 2 * a;

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const play = () => {
    cancelAnimationFrame(raf.current);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = hAbs <= HMIN * 1.01 ? 1.5 : hAbs;
    if (reduce) {
      setHAbs(HMIN);
      return;
    }
    setPlaying(true);
    const t0 = performance.now();
    const dur = 3200;
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      setHAbs(start * Math.pow(HMIN / start, e));
      if (t < 1) raf.current = requestAnimationFrame(step);
      else setPlaying(false);
    };
    raf.current = requestAnimationFrame(step);
  };

  const stop = () => {
    cancelAnimationFrame(raf.current);
    setPlaying(false);
  };

  const overlay = (s: Scale) => {
    const [x0, x1] = s.xDomain;
    const line = (m: number, cls: string) => (
      <line x1={s.sx(x0)} y1={s.sy(f(a) + m * (x0 - a))} x2={s.sx(x1)} y2={s.sy(f(a) + m * (x1 - a))} className={cls} />
    );
    const qx = a + h;
    const qy = f(qx);
    return (
      <>
        {line(tangent, 'limit__tangent')}
        {line(secant, 'limit__secant')}
        <path
          d={`M${s.sx(a)},${s.sy(f(a))} H${s.sx(qx)} V${s.sy(qy)}`}
          className="limit__triangle"
        />
        {Math.abs(s.sx(qx) - s.sx(a)) > 34 && (
          <text x={(s.sx(a) + s.sx(qx)) / 2} y={s.sy(f(a)) + 18} textAnchor="middle" className="limit__lbl">
            h
          </text>
        )}
        <circle cx={s.sx(a)} cy={s.sy(f(a))} r={6} fill={COLOR.cream} stroke="var(--bg-deep)" strokeWidth={2} />
        <circle cx={s.sx(qx)} cy={s.sy(qy)} r={6} fill={COLOR.gold} stroke="var(--bg-deep)" strokeWidth={2} />
        <text x={s.sx(a) - 10} y={s.sy(f(a)) - 10} textAnchor="end" className="limit__pt">
          P
        </text>
        <text x={s.sx(qx) + (side > 0 ? 10 : -10)} y={s.sy(qy) - 10} textAnchor={side > 0 ? 'start' : 'end'} className="limit__pt limit__pt--q">
          Q
        </text>
      </>
    );
  };

  return (
    <section className="section section--alt" id="limits">
      <div className="wrap">
        <SectionHead kicker="06 · The limit investigation" title="Where does the derivative come from?">
          <p>
            Every derivative in this investigation is built from a limit. The slope between two nearby points (a
            secant line) becomes the slope at a single point (the tangent line) as the gap shrinks to zero.
          </p>
        </SectionHead>

        <Reveal>
          <div className="definition">
            <Tex block>{"f'(a)=\\lim_{h\\to 0}\\frac{f(a+h)-f(a)}{h}"}</Tex>
          </div>
        </Reveal>

        <Reveal>
          <div className="limit">
            <div className="panel limit__graph">
              <Graph
                xDomain={[-3, 3.6]}
                yDomain={[-1.5, 10]}
                height={380}
                series={[{ id: 'f', fn: f, color: COLOR.f, width: 2.8 }]}
                overlay={overlay}
                corner={
                  <span style={{ color: COLOR.f }}>
                    <Tex>{'f(x)=x^2'}</Tex>
                  </span>
                }
                ariaLabel={`Parabola with secant slope ${fmt(secant, 3)} and tangent slope ${fmt(tangent, 3)}`}
              />
              <Legend
                items={[
                  { color: COLOR.gold, label: 'Secant line through P and Q' },
                  { color: COLOR.f1, label: <>Tangent line at P (slope <Tex>{"f'(a)"}</Tex>)</> },
                ]}
              />
            </div>

            <div className="limit__side">
              <div className="panel">
                <Slider
                  label={<>Point a</>}
                  value={a}
                  min={-2}
                  max={2}
                  step={0.05}
                  onChange={(v) => setA(Math.round(v * 100) / 100)}
                  display={<span className="mono">a = {fmt(a, 2)}</span>}
                />
                <Slider
                  label={<>Gap h (log scale)</>}
                  value={toSlider(hAbs)}
                  min={toSlider(HMIN)}
                  max={toSlider(2)}
                  step={0.001}
                  onChange={(v) => {
                    stop();
                    setHAbs(fromSlider(v));
                  }}
                  display={<span className="mono">h = {fmt(h, hAbs < 0.01 ? 4 : 3)}</span>}
                />
                <div className="limit__btns">
                  <div className="seg" role="group" aria-label="Approach direction">
                    <button type="button" className={side === 1 ? 'is-on' : ''} onClick={() => setSide(1)}>
                      h &gt; 0
                    </button>
                    <button type="button" className={side === -1 ? 'is-on' : ''} onClick={() => setSide(-1)}>
                      h &lt; 0
                    </button>
                  </div>
                  <button type="button" className="btn btn--primary btn--sm" onClick={playing ? stop : play}>
                    {playing ? 'Pause' : 'Let h → 0'}
                  </button>
                </div>
              </div>

              <div className="panel limit__read">
                <Tex block>
                  {`\\frac{f(${tx(a, 2)}${h < 0 ? '' : '+'}${tx(h, 3)})-f(${tx(a, 2)})}{${tx(h, 3)}}=\\frac{${tx(f(a + h) - f(a), 4)}}{${tx(h, 3)}}`}
                </Tex>
                <div className="limit__slopes">
                  <div className="limit__slope limit__slope--sec">
                    <span>Secant slope</span>
                    <strong className="mono">{fmt(secant, 4)}</strong>
                  </div>
                  <div className="limit__slope limit__slope--tan">
                    <span>Tangent slope</span>
                    <strong className="mono">{fmt(tangent, 4)}</strong>
                  </div>
                </div>
                <div className="limit__gap">
                  <span>Difference</span>
                  <div className="limit__bar">
                    <span style={{ width: `${Math.min(100, (Math.abs(secant - tangent) / 2) * 100)}%` }} />
                  </div>
                  <span className="mono">{fmt(Math.abs(secant - tangent), 4)}</span>
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal>
          <div className="limit__explain">
            <div>
              <h3>Why it works</h3>
              <p>
                For <Tex>{'f(x)=x^2'}</Tex> the algebra is clean:
              </p>
              <Tex block>{'\\frac{(a+h)^2-a^2}{h}=\\frac{2ah+h^2}{h}=2a+h'}</Tex>
              <p>
                The secant slope is always exactly <Tex>h</Tex> away from <Tex>2a</Tex>. As <Tex>{'h\\to 0'}</Tex>, that
                gap disappears, so <Tex>{"f'(a)=2a"}</Tex>. The secant slope approaches the instantaneous slope, and
                that limit is the derivative.
              </p>
            </div>
            <table className="table">
              <caption>
                Secant slopes at <Tex>{`a=${tx(a, 2)}`}</Tex>
              </caption>
              <thead>
                <tr>
                  <th>h</th>
                  <th>Secant slope</th>
                </tr>
              </thead>
              <tbody>
                {[1, 0.1, 0.01, 0.001].map((hv) => (
                  <tr key={hv}>
                    <td className="mono">{hv}</td>
                    <td className="mono">{fmt(2 * a + hv, 3)}</td>
                  </tr>
                ))}
                <tr className="table__limit">
                  <td>
                    <Tex>{'h\\to 0'}</Tex>
                  </td>
                  <td className="mono">{fmt(2 * a, 3)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
