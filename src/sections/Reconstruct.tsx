import { useMemo, useState } from 'preact/hooks';
import Graph, { type Series } from '../components/Graph';
import { Slider, Tex } from '../components/ui';
import { equations, f, f2, firstIntegral, originalHeight, originalSlope, secondIntegral } from '../math/quintic';
import { COLOR } from '../theme';

export default function Reconstruct() {
  const [c1, setC1] = useState(0);
  const [c2, setC2] = useState(0);
  const matches = c1 === originalSlope && c2 === originalHeight;
  const series = useMemo<Series[]>(() => [
    { id: 'second', fn: f2, label: 'f″(x)', color: COLOR.f2, dash: '2 5' },
    { id: 'first', fn: (x) => firstIntegral(x, c1), label: 'F₁(x)', color: COLOR.f1, dash: '8 5' },
    { id: 'original', fn: f, label: 'f(x)', color: COLOR.f },
    { id: 'integral', fn: (x) => secondIntegral(x, c1, c2), label: 'F₂(x)', color: COLOR.cream, dash: '12 5 2 5' },
  ], [c1, c2]);

  return (
    <section className="section" id="reconstruct" aria-labelledby="integrate-title">
      <div className="section-heading">
        <h2 id="integrate-title">Integrate twice</h2>
        <p>Change the slope and height constants to match the original curve.</p>
      </div>
      <div className="plot">
        <ul className="plot__legend" aria-label="Chart legend">
          <li style={{ color: COLOR.f2 }}><span className="curve-key curve-key--dotted" /><Tex>{"f''(x)"}</Tex> Second derivative</li>
          <li style={{ color: COLOR.f1 }}><span className="curve-key curve-key--dashed" /><Tex>{'F_1(x)'}</Tex> First integral</li>
          <li style={{ color: COLOR.cream }}><span className="curve-key curve-key--dash-dot" /><Tex>{'F_2(x)'}</Tex> Second integral</li>
          <li style={{ color: COLOR.f }}><span className="curve-key" /><Tex>f(x)</Tex> Original</li>
        </ul>
        <Graph series={series} label="Original function and both integrals of its second derivative" />
      </div>
      <div className="integration-controls">
        <Slider label={<>Slope constant <Tex>C_1</Tex></>} value={c1} min={-10} max={10} step={0.1} onChange={setC1} />
        <Slider label={<>Height constant <Tex>C_2</Tex></>} value={c2} min={-10} max={10} step={0.1} onChange={setC2} />
        <button className="btn" type="button" onClick={() => { setC1(originalSlope); setC2(originalHeight); }}>Match original</button>
      </div>
      <p className="integration-result" role="status">
        {matches ? 'The two curves match.' : <><Tex>{'F_2(x)-f(x)=(C_1+7)x+C_2-5'}</Tex></>}
      </p>
      <details className="equations">
        <summary>Antiderivative equations</summary>
        <p><Tex>{equations.f2}</Tex></p>
        <p><Tex>{equations.firstIntegral}</Tex></p>
        <p><Tex>{equations.secondIntegral}</Tex></p>
      </details>
    </section>
  );
}
