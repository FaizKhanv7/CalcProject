import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Tex } from '../components/ui';
import type { Analysis } from '../math/curves';
import type { FunctionModel } from '../math/functions';
import { fmt, fmtShort } from '../math/numeric';
import { chapters, storyText, timelineEnd } from './timeline';

const analysisOptions: [Analysis, string][] = [
  ['direction', 'Inc / Dec'], ['extrema', 'Local extrema'], ['concavity', 'Concavity'], ['inflections', 'Inflection points'],
];

/** Kumo's segmented Tabs, except that pressing the selected tab clears it. */
export function CurveNotes({ shown, selected, onChange }: {
  shown: boolean; selected: Analysis | null; onChange: (value: Analysis | null) => void;
}) {
  const buttons = useRef(new Map<Analysis, HTMLButtonElement>());
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const button = selected && buttons.current.get(selected);
    setIndicator(button ? { left: button.offsetLeft, width: button.offsetWidth } : null);
  }, [selected]);

  return (
    <div className="tabs dock" data-shown={shown} role="group" aria-label="Curve analysis">
      {indicator && <span className="tabs__indicator" style={{ width: `${indicator.width}px`, translate: `${indicator.left}px 0` }} />}
      {analysisOptions.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={selected === id}
          ref={(element) => { if (element) buttons.current.set(id, element); }}
          onClick={() => onChange(selected === id ? null : id)}>{label}</button>
      ))}
    </div>
  );
}

export type FitStatus = 'waiting' | 'drawing' | 'short' | 'fitted' | 'different';
export type ConstantsPair = readonly [number, number];

/** Both constants are close enough that the two curves nearly overlap across the whole graph. */
export function nearOriginal(model: FunctionModel, [c1, c2]: ConstantsPair) {
  const gap = Math.abs(c1 - model.constants[0].answer) * model.xBounds[1] + Math.abs(c2 - model.constants[1].answer);
  return gap < model.yMax * .05;
}

export function fitMessage(model: FunctionModel, status: FitStatus, values: ConstantsPair) {
  if (status === 'short') return 'That was too short to fit. Draw a longer curve.';
  if (status === 'different') return 'Your curve has another shape. This is the nearest fit.';
  if (status !== 'fitted') return 'Draw a curve and C₁ and C₂ change to match it.';
  const [c1, c2] = model.constants;
  return nearOriginal(model, values)
    ? `Close to the original: C₁ = ${fmtShort(c1.answer)}, C₂ = ${fmtShort(c2.answer)}`
    : 'Closest match to your drawing';
}

export function Constants({ shown, model, values, status, onClear }: {
  shown: boolean; model: FunctionModel; values: ConstantsPair; status: FitStatus; onClear: () => void;
}) {
  return (
    <div className="layer-card dock fit" data-shown={shown} role="group" aria-label="Constants of integration">
      <p className="layer-card__secondary">{fitMessage(model, status, values)}</p>
      <div className="layer-card__primary">
        <div className="fit__values">
          {values.map((value, index) => (
            <span key={index}><Tex>{`C_${index + 1}=`}</Tex> <output>{fmt(value, 2)}</output></span>
          ))}
        </div>
        <button type="button" className="button" disabled={status === 'waiting' || status === 'drawing'} onClick={onClear}>Clear</button>
      </div>
    </div>
  );
}

export function Chapters({ model, position, index, last, onSelect }: {
  model: FunctionModel;
  /** The last chapter that is unlocked. */
  position: number; index: number; last: number; onSelect: (index: number) => void;
}) {
  return (
    <footer className="chapter-bar">
      <div className="chapter-bar__position" aria-hidden="true">{String(index + 1).padStart(2, '0')} <span>/ {String(chapters.length).padStart(2, '0')}</span></div>
      <nav className="chapter-bar__nav" aria-label="Story chapters">
        <div className="chapter-bar__track" aria-hidden="true"><div style={{ transform: `scaleX(${position / timelineEnd})` }} /></div>
        {chapters.map((chapter, chapterIndex) => (
          <button key={chapter.id} title={storyText(chapter.title, model)} aria-label={storyText(chapter.title, model)} aria-current={index === chapterIndex ? 'step' : undefined}
            type="button" disabled={chapterIndex > last} onClick={() => onSelect(chapterIndex)}><span /></button>
        ))}
      </nav>
    </footer>
  );
}
