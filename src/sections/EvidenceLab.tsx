import { useMemo, useState } from 'preact/hooks';
import Graph from '../components/Graph';
import { Tex, Toggle } from '../components/ui';
import { f, f1, f2, equations } from '../math/quintic';
import { COLOR } from '../theme';

const curves = [
  { id: 'f', fn: f, color: COLOR.f, label: 'f(x)', name: 'Original function', equation: equations.f, pattern: undefined },
  { id: 'f1', fn: f1, color: COLOR.f1, dash: '8 5', label: 'f′(x)', name: 'First derivative', equation: equations.f1, pattern: 'dashed' },
  { id: 'f2', fn: f2, color: COLOR.f2, dash: '2 5', label: 'f″(x)', name: 'Second derivative', equation: equations.f2, pattern: 'dotted' },
] as const;

export default function EvidenceLab() {
  const [hidden, setHidden] = useState<string[]>([]);
  const series = useMemo(() => curves.filter(({ id }) => !hidden.includes(id)), [hidden]);
  return (
    <section className="section section--first" id="lab" aria-labelledby="explore-title">
      <div className="section-heading">
        <h2 id="explore-title">Function and derivatives</h2>
        <p>Hover or tap the graph to trace all three curves.</p>
      </div>
      <div className="plot">
        <div className="plot__controls" role="group" aria-label="Visible curves">
          {curves.map(({ id, color, name, equation, pattern }) => (
            <Toggle
              key={id}
              on={!hidden.includes(id)}
              onChange={(show) => setHidden((previous) => show ? previous.filter((item) => item !== id) : [...previous, id])}
              color={color}
              pattern={pattern}
              label={name}
            >
              <Tex>{equation}</Tex>
            </Toggle>
          ))}
        </div>
        <Graph series={series} label="Quintic and its derivatives" />
        {!series.length && <p className="plot__empty">Choose a curve to show it.</p>}
      </div>
    </section>
  );
}
