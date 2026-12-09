import { useState, type FormEvent } from 'react';
import Graph from '../components/Graph';
import { Reveal, SectionHead, Slider, Tex } from '../components/ui';
import { fmtShort, signed } from '../math/numeric';
import { COLOR } from '../theme';

const texNum = (v: number) => fmtShort(v, 1).replace('\u2212', '-');
const texSigned = (v: number) => signed(v, 1).replace('\u2212', '-');

export default function Reconstruct() {
  const [c1, setC1] = useState(-3);
  const [c2, setC2] = useState(0);

  const f = (x: number) => x ** 3 + c1 * x + c2;
  const f1 = (x: number) => 3 * x * x + c1;
  const family = [-6, -4, -2, 0, 2, 4, 6].filter((k) => Math.abs(k - c2) > 0.05);

  const fTex = `f(x)=x^3${c1 === 0 ? '' : `${texSigned(c1)}x`}${c2 === 0 ? '' : texSigned(c2)}`;
  const f1Tex = `f'(x)=3x^2${c1 === 0 ? '' : texSigned(c1)}`;

  let shape: React.ReactNode;
  if (c1 < 0) {
    const r = Math.sqrt(-c1 / 3);
    shape = (
      <>
        <strong>C₁ &lt; 0:</strong> <Tex>{"f'"}</Tex> dips below zero, so the curve has a local max and a local min at{' '}
        <Tex>{Math.abs(r - Math.round(r)) < 1e-9 ? `x=\\pm${Math.round(r)}` : `x\\approx\\pm${r.toFixed(2)}`}</Tex>.
      </>
    );
  } else if (c1 === 0) {
    shape = (
      <>
        <strong>C₁ = 0:</strong> <Tex>{"f'(0)=0"}</Tex> but <Tex>{"f'"}</Tex> never changes sign. A flat spot with no
        max or min.
      </>
    );
  } else {
    shape = (
      <>
        <strong>C₁ &gt; 0:</strong> <Tex>{"f'(x)>0"}</Tex> everywhere, so the function is always increasing. No
        turning points at all.
      </>
    );
  }

  return (
    <section className="section section--alt" id="reconstruct">
      <div className="wrap">
        <SectionHead kicker="04 · Interactive mystery" title="Can you reconstruct the function?">
          <p>
            This time you get only one piece of evidence: the second derivative. Work backward with antiderivatives and
            see how much of the original you can recover.
          </p>
        </SectionHead>

        <Reveal>
          <div className="integrate">
            <div className="integrate__step">
              <span className="integrate__label">Evidence</span>
              <Tex block>{"f''(x)=6x"}</Tex>
            </div>
            <div className="integrate__op">
              <Tex>{'\\int'}</Tex> integrate once
            </div>
            <div className="integrate__step">
              <span className="integrate__label">First derivative</span>
              <Tex block>{"f'(x)=3x^2+\\color{#e8b84a}{C_1}"}</Tex>
            </div>
            <div className="integrate__op">
              <Tex>{'\\int'}</Tex> integrate again
            </div>
            <div className="integrate__step">
              <span className="integrate__label">Original function</span>
              <Tex block>{'f(x)=x^3+\\color{#e8b84a}{C_1}x+\\color{#e8b84a}{C_2}'}</Tex>
            </div>
          </div>
          <p className="integrate__note">
            Each integration loses information, so it brings back a constant we can’t see in the evidence. These{' '}
            <span className="gold">constants are the missing information</span>.
          </p>
        </Reveal>

        <Reveal>
          <div className="recon">
            <div className="panel recon__graphs">
              <Graph
                xDomain={[-3, 3]}
                yDomain={[-12, 12]}
                height={300}
                series={[
                  ...family.map((k) => ({
                    id: `fam${k}`,
                    fn: (x: number) => x ** 3 + c1 * x + k,
                    color: COLOR.f,
                    width: 1.4,
                    opacity: 0.22,
                  })),
                  { id: 'f', fn: f, color: COLOR.f, width: 3 },
                ]}
                corner={
                  <span style={{ color: COLOR.f }}>
                    <Tex>{fTex}</Tex>
                  </span>
                }
                ariaLabel="Reconstructed function with its family of vertical shifts"
              />
              <div className="recon__pair">
                <Graph
                  xDomain={[-3, 3]}
                  yDomain={[-8, 16]}
                  height={150}
                  compact
                  series={[{ id: 'f1', fn: f1, color: COLOR.f1 }]}
                  corner={
                    <span style={{ color: COLOR.f1 }}>
                      <Tex>{f1Tex}</Tex>
                    </span>
                  }
                  ariaLabel="First derivative"
                />
                <Graph
                  xDomain={[-3, 3]}
                  yDomain={[-20, 20]}
                  height={150}
                  compact
                  series={[{ id: 'f2', fn: (x) => 6 * x, color: COLOR.f2 }]}
                  corner={
                    <span style={{ color: COLOR.f2 }}>
                      <Tex>{"f''(x)=6x"}</Tex>
                    </span>
                  }
                  ariaLabel="Second derivative, unchanged"
                />
              </div>
              <p className="recon__caption">
                Faint curves: the same <Tex>C_1</Tex> with other values of <Tex>C_2</Tex>. Every one of them has the
                same second derivative.
              </p>
            </div>

            <div className="recon__side">
              <div className="panel">
                <Slider
                  label={<>Slope constant C₁</>}
                  value={c1}
                  min={-6}
                  max={6}
                  step={0.1}
                  onChange={(v) => setC1(Math.round(v * 10) / 10)}
                  display={<span className="mono">{fmtShort(c1, 1)}</span>}
                />
                <p className="recon__explain">
                  <strong className="gold">C₁</strong> shifts <Tex>{"f'"}</Tex> up or down, which changes the slope
                  everywhere. That reshapes the curve.
                </p>
                <p className="recon__shape">{shape}</p>
              </div>
              <div className="panel">
                <Slider
                  label={<>Vertical constant C₂</>}
                  value={c2}
                  min={-6}
                  max={6}
                  step={0.1}
                  onChange={(v) => setC2(Math.round(v * 10) / 10)}
                  display={<span className="mono">{fmtShort(c2, 1)}</span>}
                />
                <p className="recon__explain">
                  <strong className="gold">C₂</strong> slides the whole graph up or down. Neither derivative graph
                  moves at all.
                </p>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal>
          <blockquote className="verdict">
            <span className="verdict__label">Finding</span>
            Knowing the second derivative alone does not uniquely determine the original function. Additional
            information is required.
          </blockquote>
        </Reveal>

        <Reveal>
          <Challenge />
        </Reveal>
      </div>
    </section>
  );
}

function Challenge() {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const n1 = parseFloat(a);
  const n2 = parseFloat(b);
  const ok1 = Math.abs(n1 - -3) < 1e-9;
  const ok2 = Math.abs(n2 - 4) < 1e-9;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="challenge panel">
      <div className="challenge__brief">
        <p className="casefile__stamp">Final challenge</p>
        <h3>Close the case with two more clues.</h3>
        <p>We still know</p>
        <Tex block>{"f''(x)=6x"}</Tex>
        <p>and a witness reports:</p>
        <div className="challenge__clues">
          <Tex>{"f'(0)=-3"}</Tex>
          <Tex>{'f(0)=4'}</Tex>
        </div>
        <p>Use them to find the constants.</p>

        <form className="challenge__form" onSubmit={submit}>
          <label>
            <Tex>{'C_1='}</Tex>
            <input
              inputMode="decimal"
              value={a}
              onChange={(e) => {
                setA(e.target.value);
                setSubmitted(false);
              }}
              aria-label="C1"
              className={submitted ? (ok1 ? 'is-ok' : 'is-bad') : ''}
            />
          </label>
          <label>
            <Tex>{'C_2='}</Tex>
            <input
              inputMode="decimal"
              value={b}
              onChange={(e) => {
                setB(e.target.value);
                setSubmitted(false);
              }}
              aria-label="C2"
              className={submitted ? (ok2 ? 'is-ok' : 'is-bad') : ''}
            />
          </label>
          <button type="submit" className="btn btn--primary">
            Submit answer
          </button>
        </form>
        {submitted && (
          <p className={`challenge__result ${ok1 && ok2 ? 'is-ok' : 'is-bad'}`} role="status">
            {ok1 && ok2
              ? 'Case solved. Both constants are correct.'
              : `Not quite. ${!ok1 ? 'Check C₁. ' : ''}${!ok2 ? 'Check C₂.' : ''} The full solution is below.`}
          </p>
        )}
      </div>

      <div className={`challenge__solution ${submitted ? 'is-open' : ''}`} aria-hidden={!submitted}>
        {submitted && (
          <>
            <h4>Solution</h4>
            <ol>
              <li>
                <Tex>{"f'(x)=3x^2+C_1"}</Tex>, so <Tex>{"f'(0)=3(0)^2+C_1=C_1"}</Tex>. The clue says this equals{' '}
                <Tex>-3</Tex>, so <Tex>{'C_1=-3'}</Tex>.
              </li>
              <li>
                <Tex>{'f(x)=x^3-3x+C_2'}</Tex>, so <Tex>{'f(0)=C_2'}</Tex>. The clue says this equals <Tex>4</Tex>, so{' '}
                <Tex>{'C_2=4'}</Tex>.
              </li>
              <li>
                The unique function is <Tex>{'f(x)=x^3-3x+4'}</Tex>, the suspect from{' '}
                <a href="#cases">Case #3</a>.
              </li>
            </ol>
            <Graph
              xDomain={[-2.6, 2.6]}
              yDomain={[-1, 9]}
              height={200}
              series={[{ id: 's', fn: (x) => x ** 3 - 3 * x + 4, color: COLOR.f, width: 3 }]}
              points={[
                { x: 0, y: 4, kind: 'plain', label: 'f(0) = 4' },
              ]}
              overlay={(s) => (
                <line x1={s.sx(-0.6)} y1={s.sy(4 + 1.8)} x2={s.sx(0.6)} y2={s.sy(4 - 1.8)} className="tangent" />
              )}
              corner={
                <span style={{ color: COLOR.f }}>
                  <Tex>{'f(x)=x^3-3x+4'}</Tex>
                </span>
              }
              ariaLabel="The solved function x cubed minus 3x plus 4, with slope minus 3 at x equals 0"
            />
            <p className="recon__caption">The gold segment has slope −3 at x = 0: both clues check out.</p>
          </>
        )}
      </div>
    </div>
  );
}
