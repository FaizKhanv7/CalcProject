import type { ReactNode } from 'react';
import Graph from '../components/Graph';
import { Legend, Reveal, SectionHead, SignChart, Tex } from '../components/ui';
import { CASES, case1Numbers, type CaseFile } from '../math/cases';
import { COLOR } from '../theme';

const d4 = (v: number) => v.toFixed(4);

export default function CaseFiles({ active, onSelect }: { active: number; onSelect: (id: number) => void }) {
  const c = CASES.find((k) => k.id === active)!;
  return (
    <section className="section" id="cases">
      <div className="wrap">
        <SectionHead kicker="03 · The case files" title="Four suspects, four lessons.">
          <p>
            Each file follows the same method: read the sign of the first derivative, then the second, and piece
            together the shape of the original function.
          </p>
        </SectionHead>

        <Reveal>
          <div className="folder">
            <div className="folder__tabs" role="tablist" aria-label="Case files">
              {CASES.map((k) => (
                <button
                  key={k.id}
                  role="tab"
                  id={`case-tab-${k.id}`}
                  aria-selected={k.id === active}
                  aria-controls="case-panel"
                  className={`folder__tab ${k.id === active ? 'is-active' : ''}`}
                  onClick={() => onSelect(k.id)}
                >
                  <span className="mono">#{k.id}</span> {k.title}
                </button>
              ))}
            </div>
            <div className="folder__body" role="tabpanel" id="case-panel" aria-labelledby={`case-tab-${active}`}>
              <CaseBody key={c.id} c={c} />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function CaseBody({ c }: { c: CaseFile }) {
  const n = c.name;
  const evidence = c.keyPoints.map((p) => ({ x: p.x }));
  const labelled = c.keyPoints.map((p) => ({
    x: p.x,
    y: p.y,
    kind: p.kind,
    label: c.id === 1 ? undefined : `(${plain(p.xLabel)}, ${plain(p.yLabel)})`,
  }));

  return (
    <article className="casefile fade-swap">
      <header className="casefile__head">
        <div>
          <p className="casefile__stamp">Case file #{c.id}</p>
          <h3>{c.title}</h3>
          <p className="casefile__intro">{c.intro}</p>
        </div>
        <div className="casefile__eqs">
          <div style={{ ['--c' as string]: COLOR.f }}>
            <Tex>{c.tex.f}</Tex>
          </div>
          <div style={{ ['--c' as string]: COLOR.f1 }}>
            <Tex>{c.tex.f1}</Tex>
          </div>
          <div style={{ ['--c' as string]: COLOR.f2 }}>
            <Tex>{c.tex.f2}</Tex>
          </div>
        </div>
      </header>

      <div className="casefile__grid">
        <div className="casefile__graphs">
          {[
            { fn: c.f, color: COLOR.f, tex: `${n}(x)`, y: c.yDomains[0], h: 230, pts: labelled },
            {
              fn: c.f1,
              color: COLOR.f1,
              tex: `${n}'(x)`,
              y: c.yDomains[1],
              h: 150,
              pts: c.keyPoints.filter((p) => p.kind !== 'inflection').map((p) => ({ x: p.x, y: 0, kind: p.kind })),
            },
            {
              fn: c.f2,
              color: COLOR.f2,
              tex: `${n}''(x)`,
              y: c.yDomains[2],
              h: 150,
              pts: c.keyPoints.filter((p) => p.kind === 'inflection').map((p) => ({ x: p.x, y: 0, kind: p.kind })),
            },
          ].map((g, i) => (
            <Graph
              key={i}
              xDomain={c.xDomain}
              yDomain={g.y as [number, number]}
              height={g.h}
              series={[{ id: 's', fn: g.fn, color: g.color }]}
              points={g.pts}
              vLines={evidence}
              piTicks={c.piTicks}
              shade={c.id === 4 ? [0, 2 * Math.PI] : null}
              corner={
                <span style={{ color: g.color }}>
                  <Tex>{g.tex}</Tex>
                </span>
              }
              ariaLabel={`Graph of ${g.tex} for case ${c.id}`}
            />
          ))}
          <Legend
            items={[
              { color: COLOR.gold, label: 'Local max / min', kind: 'dot' },
              { color: COLOR.gold, label: 'Inflection point', kind: 'diamond' },
              { color: 'rgba(232,184,74,.55)', label: 'Evidence line: same x on all three graphs' },
            ]}
          />
        </div>

        <div className="casefile__findings">
          <h4>Findings</h4>
          <dl className="findings">
            {c.findings.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>
                  <Tex>{f.value}</Tex>
                </dd>
              </div>
            ))}
          </dl>
          {c.id === 1 && (
            <p className="footnote">
              Decimal values are rounded to four places. They were found numerically and checked by substitution.
            </p>
          )}
        </div>
      </div>

      <div className="casefile__charts">
        <SignChart chart={c.firstChart} />
        <SignChart chart={c.secondChart} />
      </div>

      <div className="casefile__explain">{EXPLAIN[c.id]}</div>
    </article>
  );
}

/** Turn a small LaTeX label into plain text for SVG labels. */
function plain(s: string) {
  return s
    .replace('\\approx ', '≈')
    .replace('\\tfrac{3\\pi}{2}', '3π/2')
    .replace('\\tfrac{\\pi}{2}', 'π/2')
    .replace('\\pi', 'π')
    .replace(/^-/, '−');
}

const Step = ({ n, title, children }: { n: number; title: string; children: ReactNode }) => (
  <div className="step">
    <span className="step__n">{n}</span>
    <div>
      <h5>{title}</h5>
      {children}
    </div>
  </div>
);

const { max, min, infl } = case1Numbers;

const EXPLAIN: Record<number, ReactNode> = {
  1: (
    <>
      <h4>How the derivatives crack this case</h4>
      <div className="steps">
        <Step n={1} title="Find the critical points">
          <p>
            Set <Tex>{"f'(x)=0"}</Tex>. Testing <Tex>x=1</Tex> gives <Tex>15-12+4-7=0</Tex>, so <Tex>(x-1)</Tex> is a
            factor: <Tex>{"f'(x)=(x-1)(15x^3+15x^2+3x+7)"}</Tex>. The cubic factor has exactly one real root, which
            we find numerically: <Tex>{`x\\approx ${d4(max.x)}`}</Tex>.
          </p>
        </Step>
        <Step n={2} title="Test the sign of f′ between them">
          <p>
            <Tex>{"f'(-2)=177>0"}</Tex>, <Tex>{"f'(0)=-7<0"}</Tex>, <Tex>{"f'(2)=193>0"}</Tex>. So <Tex>f</Tex>{' '}
            rises, falls, then rises again.
          </p>
        </Step>
        <Step n={3} title="Classify the extrema">
          <p>
            At <Tex>{`x\\approx ${d4(max.x)}`}</Tex>, <Tex>f'</Tex> goes from + to −: a local maximum, height{' '}
            <Tex>{`f\\approx ${d4(max.y)}`}</Tex>. At <Tex>x=1</Tex>, <Tex>f'</Tex> goes from − to +: a local
            minimum, <Tex>f(1)=3-4+2-7+5=-1</Tex>.
          </p>
        </Step>
        <Step n={4} title="Find where concavity can change">
          <p>
            Set <Tex>{"f''(x)=60x^3-24x+4=0"}</Tex>. This cubic has three real roots, all irrational:{' '}
            <Tex>{`x\\approx ${d4(infl[0].x)},\\ ${d4(infl[1].x)},\\ ${d4(infl[2].x)}`}</Tex>.
          </p>
        </Step>
        <Step n={5} title="Test the sign of f″">
          <p>
            <Tex>{"f''(-1)=-32"}</Tex>, <Tex>{"f''(0)=4"}</Tex>, <Tex>{"f''(0.3)=-1.58"}</Tex>,{' '}
            <Tex>{"f''(1)=40"}</Tex>. The sign changes at each root, so all three are inflection points.
          </p>
        </Step>
        <Step n={6} title="Cross-check with the second derivative test">
          <p>
            <Tex>{`f''(${d4(max.x)})\\approx ${d4(f2(max.x))}<0`}</Tex> confirms the maximum (concave down), and{' '}
            <Tex>{"f''(1)=40>0"}</Tex> confirms the minimum (concave up).
          </p>
        </Step>
      </div>
      <p className="note">
        Notice the local minimum at <Tex>{`(1,-1)`}</Tex> is exact, but every other key coordinate is a decimal
        approximation. Real evidence is often messy; numerical methods let us keep investigating anyway.
      </p>
    </>
  ),
  2: (
    <>
      <h4>How the derivatives crack this case</h4>
      <div className="steps">
        <Step n={1} title="Critical points">
          <p>
            <Tex>{"f'(x)=3x^2-3=3(x+1)(x-1)=0"}</Tex> gives <Tex>{'x=\\pm1'}</Tex>.
          </p>
        </Step>
        <Step n={2} title="Increasing and decreasing">
          <p>
            <Tex>f'</Tex> is positive outside <Tex>[-1,1]</Tex> and negative inside, so the curve climbs, dips, and
            climbs again. That makes <Tex>(-1,2)</Tex> a local max and <Tex>(1,-2)</Tex> a local min.
          </p>
        </Step>
        <Step n={3} title="Concavity">
          <p>
            <Tex>{"f''(x)=6x"}</Tex> is negative for <Tex>{'x<0'}</Tex> (concave down) and positive for{' '}
            <Tex>{'x>0'}</Tex> (concave up). It changes sign at <Tex>x=0</Tex>, so <Tex>(0,0)</Tex> is the
            inflection point.
          </p>
        </Step>
      </div>
      <p className="note">
        The inflection point sits exactly halfway between the two extrema. That’s true of every cubic: it’s the
        curve’s center of symmetry.
      </p>
    </>
  ),
  3: (
    <>
      <div className="fingerprint-callout">
        <div className="fingerprint-callout__eqs">
          <div>
            <span className="mono">Case #2</span>
            <Tex>{"f'(x)=3x^2-3\\qquad f''(x)=6x"}</Tex>
          </div>
          <div>
            <span className="mono">Case #3</span>
            <Tex>{"g'(x)=3x^2-3\\qquad g''(x)=6x"}</Tex>
          </div>
          <span className="match">Identical match</span>
        </div>
        <p>
          The derivative evidence for Cases #2 and #3 is the same, clue for clue. Yet{' '}
          <Tex>{'g(x)=f(x)+4'}</Tex>. Adding a constant shifts a graph straight up without changing its slope
          anywhere, because the derivative of a constant is zero:
        </p>
        <Tex block>{"\\frac{d}{dx}\\big[f(x)+4\\big]=f'(x)+0=f'(x)"}</Tex>
        <p>
          Every x-value in the findings stays the same. Only the y-values move up by 4: the max goes from{' '}
          <Tex>(-1,2)</Tex> to <Tex>(-1,6)</Tex>, the min from <Tex>(1,-2)</Tex> to <Tex>(1,2)</Tex>, and the
          inflection point from <Tex>(0,0)</Tex> to <Tex>(0,4)</Tex>.
        </p>
      </div>
      <p className="note">
        This is the central twist of the investigation: from derivatives alone, Cases #2 and #3 are
        indistinguishable. Try it yourself in the <a href="#fingerprints">Identical Fingerprints experiment</a>.
      </p>
    </>
  ),
  4: (
    <>
      <h4>How the derivatives crack this case</h4>
      <div className="steps">
        <Step n={1} title="Critical points on [0, 2π]">
          <p>
            <Tex>{"f'(x)=\\cos x=0"}</Tex> at <Tex>{'x=\\tfrac{\\pi}{2}'}</Tex> and <Tex>{'x=\\tfrac{3\\pi}{2}'}</Tex>.
            Cosine is positive, then negative, then positive, so sine peaks at <Tex>{'(\\tfrac{\\pi}{2},1)'}</Tex>{' '}
            and bottoms out at <Tex>{'(\\tfrac{3\\pi}{2},-1)'}</Tex>.
          </p>
        </Step>
        <Step n={2} title="Concavity">
          <p>
            <Tex>{"f''(x)=-\\sin x"}</Tex> is negative on <Tex>{'(0,\\pi)'}</Tex> and positive on{' '}
            <Tex>{'(\\pi,2\\pi)'}</Tex>. It changes sign at <Tex>{'x=\\pi'}</Tex>, giving the interior inflection point{' '}
            <Tex>{'(\\pi,0)'}</Tex>.
          </p>
        </Step>
        <Step n={3} title="The pattern repeats">
          <p>
            Each derivative is the previous graph shifted left by a quarter period:{' '}
            <Tex>{'\\cos x=\\sin(x+\\tfrac{\\pi}{2})'}</Tex>. Outside the shaded window, every clue repeats every{' '}
            <Tex>{'2\\pi'}</Tex>.
          </p>
        </Step>
      </div>
      <p className="note">
        Concavity also changes at the endpoints <Tex>x=0</Tex> and <Tex>{'x=2\\pi'}</Tex>, but they’re on the boundary of
        the interval we studied, so we only count <Tex>{'(\\pi,0)'}</Tex> as an interior inflection point.
      </p>
    </>
  ),
};

function f2(x: number) {
  return 60 * x ** 3 - 24 * x + 4;
}
