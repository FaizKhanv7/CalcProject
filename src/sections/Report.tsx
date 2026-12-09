import { Reveal, SectionHead, Tex } from '../components/ui';
import { COLOR } from '../theme';

const rules = [
  {
    title: 'First derivative',
    color: COLOR.f1,
    rows: [
      ["f'(x)>0", 'Increasing.'],
      ["f'(x)<0", 'Decreasing.'],
      ["f'(x)=0", 'Possible critical point; further analysis is needed.'],
    ],
  },
  {
    title: 'Second derivative',
    color: COLOR.f2,
    rows: [
      ["f''(x)>0", 'Concave up.'],
      ["f''(x)<0", 'Concave down.'],
      [
        "f''\\text{ changes sign}",
        'Inflection point, assuming the function is defined and continuous there.',
      ],
    ],
  },
  {
    title: 'Working backward',
    color: COLOR.gold,
    rows: [
      ["\\int f''(x)\\,dx", "Gives f′(x), plus a constant C₁."],
      ["\\int f'(x)\\,dx", 'Gives f(x), plus another constant C₂.'],
      ['f(a),\\ f\'(a)', 'Additional conditions are needed to determine a unique function.'],
    ],
  },
];

const limits = [
  'Derivative analysis assumes the necessary derivatives exist.',
  <>
    A zero first derivative does not automatically mean a maximum or minimum. (<Tex>{'x^3'}</Tex> has{' '}
    <Tex>{"f'(0)=0"}</Tex> but keeps rising.)
  </>,
  <>
    A zero second derivative does not automatically mean an inflection point. (<Tex>{'x^4'}</Tex> has{' '}
    <Tex>{"f''(0)=0"}</Tex> but is concave up on both sides.)
  </>,
  'Derivatives alone cannot reveal the original function’s vertical position.',
  'Numerical approximations may be necessary for complicated roots, as in Case #1.',
];

export default function Report() {
  return (
    <section className="section" id="report">
      <div className="wrap">
        <SectionHead kicker="07 · Final evidence report" title="What have we learned?">
          <p>A one-page reference for reading derivatives, and an honest list of what they can’t tell us.</p>
        </SectionHead>

        <div className="report">
          {rules.map((r, i) => (
            <Reveal key={r.title} delay={i * 80} className="report__col">
              <div className="report__card" style={{ ['--c' as string]: r.color }}>
                <h3>{r.title}</h3>
                <dl>
                  {r.rows.map(([cond, meaning]) => (
                    <div key={cond}>
                      <dt>
                        <Tex>{cond}</Tex>
                      </dt>
                      <dd>{meaning}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="caveats">
            <h3>Assumptions and limitations</h3>
            <ol>
              {limits.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ol>
          </div>
        </Reveal>

        <Reveal>
          <div className="closed">
            <div className="closed__stamp" aria-hidden="true">
              Case closed
            </div>
            <p className="closed__title">Case closed.</p>
            <p className="closed__text">
              Derivatives may not reveal everything about a function, but with the right clues, we can uncover an
              incredible amount.
            </p>
            <a href="#top" className="btn btn--ghost">
              Back to the beginning
            </a>
          </div>
        </Reveal>
      </div>
      <footer className="footer wrap">
        <span>The Derivative Detective</span>
        <span>A companion to an AP Calculus AB/BC project on reconstructing functions from their derivatives.</span>
      </footer>
    </section>
  );
}
