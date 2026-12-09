import Graph from '../components/Graph';
import { Reveal, SectionHead, Tex } from '../components/ui';
import { CASES } from '../math/cases';
import { COLOR } from '../theme';

const chain = [
  {
    tex: 'f(x)',
    name: 'Original function',
    color: COLOR.f,
    fn: (x: number) => x ** 3 - 3 * x,
    y: [-4, 4] as [number, number],
    note: 'Where the function is: its height at every x.',
  },
  {
    tex: "f'(x)",
    name: 'First derivative',
    color: COLOR.f1,
    fn: (x: number) => 3 * x * x - 3,
    y: [-5, 10] as [number, number],
    note: 'Slope. Positive means rising, negative means falling.',
  },
  {
    tex: "f''(x)",
    name: 'Second derivative',
    color: COLOR.f2,
    fn: (x: number) => 6 * x,
    y: [-13, 13] as [number, number],
    note: 'How the slope changes: concavity, and where it flips.',
  },
];

export default function Mystery({ onOpenCase }: { onOpenCase: (id: number) => void }) {
  return (
    <section className="section" id="mystery">
      <div className="wrap">
        <SectionHead kicker="01 · The case begins" title="A function has gone missing.">
          <p className="lede-quote">
            An original function has disappeared. All that remains is mathematical evidence: its first and second
            derivatives. Your job is to reconstruct what happened.
          </p>
        </SectionHead>

        <Reveal>
          <div className="chain" role="list">
            {chain.map((c, i) => (
              <div className="chain__step" role="listitem" key={c.tex}>
                <div className="chain__card" style={{ ['--c' as string]: c.color }}>
                  <div className="chain__head">
                    <Tex>{c.tex}</Tex>
                    <span>{c.name}</span>
                  </div>
                  <Graph
                    xDomain={[-2.4, 2.4]}
                    yDomain={c.y}
                    height={130}
                    compact
                    series={[{ id: 'c', fn: c.fn, color: c.color }]}
                    ariaLabel={`${c.name} graph for x cubed minus 3x`}
                  />
                  <p>{c.note}</p>
                </div>
                {i < chain.length - 1 && (
                  <div className="chain__arrow" aria-hidden="true">
                    <span className="chain__arrow-fwd">differentiate</span>
                    <svg viewBox="0 0 60 40">
                      <path d="M4 14 H52 M44 7 L53 14 L44 21" className="arrow-fwd" />
                      <path d="M56 28 H8 M16 21 L7 28 L16 35" className="arrow-back" />
                    </svg>
                    <span className="chain__arrow-back">integrate</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Reveal>

        <div className="clues">
          <Reveal className="clue" delay={0}>
            <span className="clue__no">Clue A</span>
            <h3>The first derivative</h3>
            <p>
              reveals slope. Where <Tex>{"f'(x)>0"}</Tex> the function is increasing; where <Tex>{"f'(x)<0"}</Tex> it is
              decreasing.
            </p>
          </Reveal>
          <Reveal className="clue" delay={80}>
            <span className="clue__no">Clue B</span>
            <h3>The second derivative</h3>
            <p>
              reveals concavity. A sign change in <Tex>{"f''(x)"}</Tex> marks an inflection point, where the curve
              switches its bend.
            </p>
          </Reveal>
          <Reveal className="clue" delay={160}>
            <span className="clue__no">Clue C</span>
            <h3>Working backward</h3>
            <p>
              through integration doesn’t give one answer. It gives a <em>family</em> of possible original functions,
              one for every constant.
            </p>
          </Reveal>
        </div>

        <Reveal>
          <div className="docket">
            <div className="docket__head">
              <h3>The docket</h3>
              <p>Four case files, each a different lesson about what derivatives can and can’t tell us.</p>
            </div>
            <ol className="docket__list">
              {CASES.map((c) => (
                <li key={c.id}>
                  <button type="button" className="docket__item" onClick={() => onOpenCase(c.id)}>
                    <span className="docket__no">#{c.id}</span>
                    <span className="docket__body">
                      <strong>{c.title}</strong>
                      <Tex>{c.tex.f}</Tex>
                      <span className="docket__tag">{c.tagline}</span>
                    </span>
                    <span className="docket__go" aria-hidden="true">
                      →
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
