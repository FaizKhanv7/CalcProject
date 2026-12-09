import { useMemo, useState } from 'react';
import Graph, { type GraphPoint, type Scale } from '../components/Graph';
import { Legend, Reveal, SectionHead, Slider, Tex, Toggle } from '../components/ui';
import { CASES, KIND_LABEL, type CaseFile } from '../math/cases';
import { clamp, fmt } from '../math/numeric';
import { COLOR } from '../theme';

type Vis = { f: boolean; f1: boolean; f2: boolean };

const CHIP = { max: 'Max', min: 'Min', inflection: 'Inflection', flat: 'Flat' } as const;

const START_X: Record<number, number> = { 1: -0.4, 2: 0.6, 3: 0.6, 4: Math.PI / 4 };

export default function EvidenceLab() {
  const [caseId, setCaseId] = useState(1);
  const c = CASES.find((k) => k.id === caseId)!;
  const [x, setX] = useState(START_X[1]);
  const [vis, setVis] = useState<Vis>({ f: true, f1: true, f2: true });
  const [showKey, setShowKey] = useState(true);
  const [mode, setMode] = useState<'scrub' | 'pan'>('scrub');
  const [xd, setXd] = useState<[number, number]>(c.xDomain);
  const [yds, setYds] = useState(c.yDomains);

  const pickCase = (k: CaseFile) => {
    setCaseId(k.id);
    setX(START_X[k.id]);
    setXd(k.xDomain);
    setYds(k.yDomains);
  };

  const snapPick = (raw: number) => {
    const [a, b] = c.xDomain;
    let v = clamp(raw, Math.min(a, xd[0]), Math.max(b, xd[1]));
    const tol = (xd[1] - xd[0]) * 0.012;
    for (const p of c.keyPoints) if (Math.abs(p.x - v) < tol) v = p.x;
    setX(v);
  };

  const zoom = (factor: number) => {
    const cx = x >= xd[0] && x <= xd[1] ? x : (xd[0] + xd[1]) / 2;
    setXd([cx - (cx - xd[0]) * factor, cx + (xd[1] - cx) * factor]);
    setYds(
      (prev) =>
        prev.map(([lo, hi]) => {
          const m = (lo + hi) / 2;
          return [m - ((hi - lo) / 2) * factor, m + ((hi - lo) / 2) * factor];
        }) as typeof prev,
    );
  };
  const reset = () => {
    setXd(c.xDomain);
    setYds(c.yDomains);
  };

  const fx = c.f(x);
  const f1x = c.f1(x);
  const f2x = c.f2(x);
  const n = c.name;

  const keyFor = (which: 0 | 1 | 2): GraphPoint[] => {
    if (!showKey) return [];
    return c.keyPoints
      .filter((p) => (which === 0 ? true : which === 1 ? p.kind !== 'inflection' : p.kind === 'inflection'))
      .map((p) => ({
        x: p.x,
        y: which === 0 ? p.y : 0,
        kind: p.kind,
      }));
  };

  const near = c.keyPoints.find((p) => Math.abs(p.x - x) < 1e-9);

  const graphs = [
    { key: 'f' as const, tex: `${n}(x)`, fn: c.f, color: COLOR.f, label: 'Original function' },
    { key: 'f1' as const, tex: `${n}'(x)`, fn: c.f1, color: COLOR.f1, label: 'First derivative' },
    { key: 'f2' as const, tex: `${n}''(x)`, fn: c.f2, color: COLOR.f2, label: 'Second derivative' },
  ];

  const tangent = (s: Scale) => {
    if (!Number.isFinite(fx)) return null;
    // a fixed on-screen length tangent segment
    const pxPerX = (s.sx(1) - s.sx(0));
    const pxPerY = (s.sy(0) - s.sy(1));
    const slopePx = f1x * (pxPerY / pxPerX);
    const L = 70;
    const dxp = L / Math.sqrt(1 + slopePx * slopePx);
    const dx = dxp / pxPerX;
    return (
      <line
        x1={s.sx(x - dx)}
        y1={s.sy(fx - f1x * dx)}
        x2={s.sx(x + dx)}
        y2={s.sy(fx + f1x * dx)}
        className="tangent"
      />
    );
  };

  const xDisplay = c.piTicks ? `${fmt(x, 4)}  (≈ ${fmt(x / Math.PI, 3)}π)` : fmt(x, 4);
  const evidence = useMemo(() => describe(n, f1x, f2x), [n, f1x, f2x]);

  return (
    <section className="section section--alt" id="lab">
      <div className="wrap">
        <SectionHead kicker="02 · The evidence lab" title="Three graphs, one suspect.">
          <p>
            Drag across any graph to move the investigation point. All three graphs share the same x-axis, so you can
            read the slope, the concavity, and the function itself at once.
          </p>
        </SectionHead>

        <Reveal>
          <div className="tabs" role="tablist" aria-label="Choose a case">
            {CASES.map((k) => (
              <button
                key={k.id}
                role="tab"
                aria-selected={k.id === caseId}
                className={`tab ${k.id === caseId ? 'is-active' : ''}`}
                onClick={() => pickCase(k)}
              >
                <span className="tab__no">#{k.id}</span>
                <span className="tab__title">{k.title}</span>
              </button>
            ))}
          </div>

          <div className="lab">
            <div className="lab__graphs panel">
              <div className="lab__toolbar">
                <div className="lab__toggles">
                  {graphs.map((g) => (
                    <Toggle key={g.key} on={vis[g.key]} color={g.color} onChange={(v) => setVis({ ...vis, [g.key]: v })}>
                      <Tex>{g.tex}</Tex>
                    </Toggle>
                  ))}
                  <Toggle on={showKey} color={COLOR.gold} onChange={setShowKey}>
                    Key points
                  </Toggle>
                </div>
                <div className="lab__view">
                  <div className="seg" role="group" aria-label="Drag mode">
                    <button type="button" className={mode === 'scrub' ? 'is-on' : ''} onClick={() => setMode('scrub')}>
                      Trace
                    </button>
                    <button type="button" className={mode === 'pan' ? 'is-on' : ''} onClick={() => setMode('pan')}>
                      Pan
                    </button>
                  </div>
                  <button type="button" className="icon-btn" onClick={() => zoom(0.7)} aria-label="Zoom in">
                    +
                  </button>
                  <button type="button" className="icon-btn" onClick={() => zoom(1 / 0.7)} aria-label="Zoom out">
                    −
                  </button>
                  <button type="button" className="icon-btn icon-btn--text" onClick={reset}>
                    Reset
                  </button>
                </div>
              </div>

              {graphs.every((g) => !vis[g.key]) && (
                <p className="lab__empty">All graphs are hidden. Switch one back on above.</p>
              )}

              {graphs.map((g, i) =>
                vis[g.key] ? (
                  <Graph
                    key={`${c.id}-${g.key}`}
                    xDomain={xd}
                    yDomain={yds[i]}
                    height={i === 0 ? 250 : 180}
                    series={[{ id: g.key, fn: g.fn, color: g.color }]}
                    points={keyFor(i as 0 | 1 | 2)}
                    vLines={showKey ? c.keyPoints.map((p) => ({ x: p.x })) : []}
                    marker={x}
                    piTicks={c.piTicks}
                    mode={mode}
                    onPick={snapPick}
                    onView={(nx, ny) => {
                      setXd(nx);
                      setYds((prev) => prev.map((d, j) => (j === i ? ny : d)) as typeof prev);
                    }}
                    overlay={i === 0 ? tangent : undefined}
                    corner={
                      <span style={{ color: g.color }}>
                        <Tex>{i === 0 ? c.tex.f : i === 1 ? c.tex.f1 : c.tex.f2}</Tex>
                      </span>
                    }
                    ariaLabel={`${g.label} of case ${c.id}`}
                  />
                ) : null,
              )}
              <Legend
                items={[
                  { color: COLOR.gold, label: 'Local max / min', kind: 'dot' },
                  { color: COLOR.gold, label: 'Inflection point', kind: 'diamond' },
                  { color: COLOR.gold, label: 'Tangent line at x', kind: 'line' },
                ]}
              />
            </div>

            <aside className="lab__side">
              <div className="panel lab__control">
                <Slider
                  label={<>Investigation point</>}
                  value={x}
                  min={c.xDomain[0]}
                  max={c.xDomain[1]}
                  step={0.001}
                  onChange={snapPick}
                  display={<span className="mono">x = {fmt(x, 3)}</span>}
                />
                <div className="clue-chips" aria-label="Jump to a key point">
                  {c.keyPoints.map((p) => (
                    <button
                      key={p.x}
                      type="button"
                      className={`chip ${near === p ? 'is-on' : ''}`}
                      onClick={() => setX(p.x)}
                    >
                      {p.kind === 'inflection' ? '◇' : '●'} {CHIP[p.kind]}{' '}
                      <Tex>{`x=${p.xLabel.replace('\\approx ', '')}`}</Tex>
                    </button>
                  ))}
                </div>
              </div>

              <div className="panel readout" aria-live="polite">
                <dl>
                  <div>
                    <dt>x</dt>
                    <dd className="mono">{xDisplay}</dd>
                  </div>
                  <div style={{ ['--c' as string]: COLOR.f }}>
                    <dt>
                      <Tex>{`${n}(x)`}</Tex>
                    </dt>
                    <dd className="mono">{fmt(fx, 4)}</dd>
                  </div>
                  <div style={{ ['--c' as string]: COLOR.f1 }}>
                    <dt>
                      <Tex>{`${n}'(x)`}</Tex>
                    </dt>
                    <dd className="mono">{fmt(f1x, 4)}</dd>
                  </div>
                  <div style={{ ['--c' as string]: COLOR.f2 }}>
                    <dt>
                      <Tex>{`${n}''(x)`}</Tex>
                    </dt>
                    <dd className="mono">{fmt(f2x, 4)}</dd>
                  </div>
                </dl>
              </div>

              <div className="panel evidence">
                <h3>What the evidence says</h3>
                <ul>
                  {evidence.map((e, i) => (
                    <li key={i} style={{ ['--c' as string]: e.color }}>
                      <strong>{e.head}</strong> {e.body}
                    </li>
                  ))}
                </ul>
                {near && (
                  <div className="evidence__found">
                    <span className="evidence__badge">Clue found</span>
                    <p>
                      <strong>{KIND_LABEL[near.kind]}</strong> at <Tex>{`(${near.xLabel},\\ ${near.yLabel})`}</Tex>.{' '}
                      {near.kind === 'max' && <>The first derivative changes from positive to negative here.</>}
                      {near.kind === 'min' && <>The first derivative changes from negative to positive here.</>}
                      {near.kind === 'inflection' && <>The second derivative changes sign here, so concavity flips.</>}
                    </p>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function describe(n: string, d1: number, d2: number) {
  const eps = 1e-6;
  const out: { head: string; body: string; color: string }[] = [];
  if (Math.abs(d1) < eps) {
    out.push({
      head: `${n}′(x) = 0.`,
      body: `The tangent line is horizontal. This is a critical point, but only a sign change in ${n}′ makes it a max or min.`,
      color: COLOR.f1,
    });
  } else if (d1 > 0) {
    out.push({ head: `${n}′(x) > 0.`, body: `The slope is positive, so ${n} is increasing here.`, color: COLOR.f1 });
  } else {
    out.push({ head: `${n}′(x) < 0.`, body: `The slope is negative, so ${n} is decreasing here.`, color: COLOR.f1 });
  }
  if (Math.abs(d2) < eps) {
    out.push({
      head: `${n}″(x) = 0.`,
      body: `Concavity may be about to change. It's an inflection point only if ${n}″ changes sign.`,
      color: COLOR.f2,
    });
  } else if (d2 > 0) {
    out.push({
      head: `${n}″(x) > 0.`,
      body: `The slope is increasing, so ${n} is concave up (bending like a cup).`,
      color: COLOR.f2,
    });
  } else {
    out.push({
      head: `${n}″(x) < 0.`,
      body: `The slope is decreasing, so ${n} is concave down (bending like a cap).`,
      color: COLOR.f2,
    });
  }
  return out;
}
