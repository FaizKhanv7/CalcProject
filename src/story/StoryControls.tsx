import { useEffect, useRef, useState } from 'preact/hooks';
import { Tex } from '../components/ui';
import type { Analysis } from '../math/curves';
import { originalHeight, originalSlope } from '../math/quintic';
import { GlassSurface } from './glass';
import { chapters, timelineEnd } from './timeline';

const options: [Analysis, string][] = [
  ['direction', 'Inc / Dec'], ['extrema', 'Local extrema'], ['concavity', 'Concavity'], ['inflections', 'Inflection points'],
];

export function CurveNotes({ open, onOpen, selected, onChange }: {
  open: boolean; onOpen: () => void; selected: Analysis | null; onChange: (value: Analysis | null) => void;
}) {
  const focusTarget = useRef<HTMLButtonElement>(null);
  const openedByKeyboard = useRef(false);

  useEffect(() => {
    if (open && openedByKeyboard.current) {
      focusTarget.current?.focus({ preventScroll: true });
      openedByKeyboard.current = false;
    }
  }, [open]);

  return (
    <div className="notes-dock">
      {!open ? (
        <div className="analysis-orbit" onPointerMove={(event) => {
          if (event.pointerType !== 'mouse') return;
          const target = event.currentTarget;
          const bounds = target.getBoundingClientRect();
          target.style.setProperty('--magnet-x', `${(event.clientX - bounds.left - bounds.width / 2) * .22}px`);
          target.style.setProperty('--magnet-y', `${(event.clientY - bounds.top - bounds.height / 2) * .22}px`);
        }} onPointerLeave={(event) => {
          event.currentTarget.style.removeProperty('--magnet-x');
          event.currentTarget.style.removeProperty('--magnet-y');
        }}>
          <button className="glass icon-pill analysis-trigger" type="button" aria-label="Open curve analysis" onClick={(event) => {
            openedByKeyboard.current = event.detail === 0;
            onOpen();
          }}>
            <GlassSurface delay={580} />
            <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true">
              <path d="m5 3 13 9-6 .6-2.9 5.3L5 3Z" />
            </svg>
          </button>
        </div>
      ) : (
        <div className="glass analysis-pill" role="group" aria-label="Curve analysis">
          <GlassSurface delay={620} />
          <div className="analysis-pill__segments">
            {options.map(([id, label], index) => (
              <button key={id} ref={index === 0 ? focusTarget : undefined} type="button" aria-pressed={selected === id}
                onClick={() => onChange(selected === id ? null : id)}>{label}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

type ConstantsPair = readonly [number, number];

function ConstantSlider({ index, value, playing, emphasized, onChange }: {
  index: 1 | 2; value: number; playing: boolean; emphasized: boolean; onChange: (value: number) => void;
}) {
  const min = index === 1 ? -12 : -3;
  const max = index === 1 ? 4 : 12;
  return (
    <div className="glass constant-slider" data-emphasized={emphasized}>
      <GlassSurface delay={1430} />
      <label className={index === 2 ? 'constant-slider__input constant-slider__input--right' : 'constant-slider__input'}
        style={{ '--pct': `${(value - min) * 100 / (max - min)}%` }}>
        <Tex>{`C_${index}`}</Tex>
        <input type="range" aria-label={`C${index}`} min={min} max={max} step={playing ? 'any' : .5}
          value={value} title={`C${index} = ${Number(value.toFixed(2))}`}
          onInput={(event) => onChange(event.currentTarget.valueAsNumber)} />
      </label>
    </div>
  );
}

function LiquidFormation() {
  // SmoothUI Gooey Filter's blur/alpha threshold joins each lobe to the neck.
  return (
    <div className="liquid-formation" aria-hidden="true">
      <svg className="liquid-formation__definitions" width="0" height="0">
        <defs>
          <filter id="dock-goo" x="-15%" y="-70%" width="130%" height="240%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="4.2" result="soft" />
            <feColorMatrix in="soft" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8" />
          </filter>
        </defs>
      </svg>
      <div className="liquid-formation__body">
        <span className="liquid-neck" />
        <span className="liquid-lobe liquid-lobe--left" />
        <span className="liquid-lobe liquid-lobe--right" />
        <span className="liquid-lobe liquid-lobe--center" />
      </div>
    </div>
  );
}

export function Constants({ values, onChange, onRestart }: {
  values: ConstantsPair; onChange: (values: ConstantsPair) => void; onRestart: () => void;
}) {
  const [playing, setPlaying] = useState(false);
  const frame = useRef(0);
  const timeout = useRef(0);
  const [activeSliders, setActiveSliders] = useState<1 | 2 | 'both' | null>(null);

  function stop() {
    cancelAnimationFrame(frame.current);
    window.clearTimeout(timeout.current);
    setPlaying(false);
    setActiveSliders(null);
  }

  useEffect(() => () => {
    cancelAnimationFrame(frame.current);
    window.clearTimeout(timeout.current);
  }, []);

  function play() {
    if (playing) {
      stop();
      return;
    }
    setPlaying(true);
    const slopeTarget = values[0] < -6 ? 2 : -10;
    const heightTarget = values[1] >= 6 ? -2 : 10;
    const steps = [
      { values: [slopeTarget, values[1]], duration: 1050, active: 1 },
      { values: [slopeTarget, heightTarget], duration: 1050, active: 2 },
      { values: [slopeTarget === 2 ? -5 : 2, heightTarget === 10 ? 1 : 9], duration: 1350, active: 'both' },
      { values: [originalSlope, originalHeight], duration: 1500, active: 'both' },
    ] as const;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let index = 0;
      function jump() {
        const step = steps[index++];
        setActiveSliders(step.active);
        onChange(step.values);
        if (index < steps.length) timeout.current = window.setTimeout(jump, 850);
        else stop();
      }
      jump();
      return;
    }

    let start: number | undefined;
    let index = 0;
    function animate(time: number) {
      start ??= time;
      while (index < steps.length && time - start >= steps[index].duration) {
        start += steps[index].duration;
        index++;
      }
      const step = steps[index];
      if (!step) {
        onChange(steps[steps.length - 1].values);
        stop();
        return;
      }
      setActiveSliders(step.active);
      const from = steps[index - 1]?.values ?? values;
      const t = (time - start) / step.duration;
      const ease = t ** 3 * (t * (t * 6 - 15) + 10);
      onChange([
        from[0] + (step.values[0] - from[0]) * ease,
        from[1] + (step.values[1] - from[1]) * ease,
      ]);
      frame.current = requestAnimationFrame(animate);
    }
    frame.current = requestAnimationFrame(animate);
  }

  return (
    <>
      <div className="constants" role="group" aria-label="Constants of integration">
        <LiquidFormation />
        <div className="constants__controls">
          <ConstantSlider index={1} value={values[0]} playing={playing} emphasized={activeSliders === 1 || activeSliders === 'both'} onChange={(value) => { stop(); onChange([value, values[1]]); }} />
          <button className="glass icon-pill constants__play" type="button" aria-label={playing ? 'Pause constants animation' : 'Play constants animation'} onClick={play}>
            <GlassSurface delay={1430} />
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              {playing ? <path d="M8 5h3v14H8zm5 0h3v14h-3z" /> : <path d="M8 5v14l11-7z" />}
            </svg>
          </button>
          <ConstantSlider index={2} value={values[1]} playing={playing} emphasized={activeSliders === 2 || activeSliders === 'both'} onChange={(value) => { stop(); onChange([values[0], value]); }} />
        </div>
      </div>
      <button className="pill story-back" type="button" onClick={onRestart}><span aria-hidden="true">↶</span> Start over</button>
    </>
  );
}

export function Chapters({ position, index, onSelect }: {
  position: number; index: number; onSelect: (index: number) => void;
}) {
  return (
    <footer className="chapter-bar">
      <div className="chapter-bar__position" aria-hidden="true">{String(index + 1).padStart(2, '0')} <span>/ {String(chapters.length).padStart(2, '0')}</span></div>
      <nav className="chapter-bar__nav" aria-label="Story chapters">
        <div className="chapter-bar__track" aria-hidden="true"><div style={{ transform: `scaleX(${position / timelineEnd})` }} /></div>
        {chapters.map((chapter, chapterIndex) => (
          <button key={chapter.id} title={chapter.title} aria-label={chapter.title} aria-current={index === chapterIndex ? 'step' : undefined}
            type="button" onClick={() => onSelect(chapterIndex)}><span /></button>
        ))}
      </nav>
    </footer>
  );
}
