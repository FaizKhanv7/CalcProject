import { useEffect, useRef, useState } from 'preact/hooks';

import { Arrow, Close } from '../components/icons';
import type { Analysis } from '../math/curves';
import { fitConstants, type Point } from '../math/fit';
import type { FunctionModel } from '../math/functions';
import { DoodleButton } from './Doodle';
import { reducedMotion, travel } from './motion';
import { Plot } from './Plot';
import { Chapters, Constants, CurveNotes, fitMessage, type ConstantsPair, type FitStatus } from './StoryControls';
import { chapterIndex, chapters, clamp, drawEnd, readTimeline, slopeRestStart, storyText, timelineEnd } from './timeline';

const idleTime = 6700;
const nextSectionTime = 1600;
const fitTime = 600;

export function Story({ model, onRestart }: { model: FunctionModel; onRestart: () => void }) {
  const startValues: ConstantsPair = [model.constants[0].start, model.constants[1].start];
  const track = useRef<HTMLElement>(null);
  const graph = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(0);
  const [hint, setHint] = useState(false);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [values, setValues] = useState(startValues);
  const [stroke, setStroke] = useState<readonly Point[]>([]);
  const [status, setStatus] = useState<FitStatus>('waiting');
  /** Which doodle run is on the graph. Zero means he isn't there. */
  const [doodle, setDoodle] = useState(0);
  // The doodle guy can finish the opening curve before any scrolling.
  const [introDrawn, setIntroDrawn] = useState(false);
  const doodleRuns = useRef(0);
  const doodlePosition = useRef(0);
  const fitFrame = useRef(0);
  const stopTravel = useRef(() => {});
  const { chapter, index, progress } = readTimeline(position);
  const intro = introDrawn ? 1 : clamp(progress / drawEnd);
  const atStart = position < .01 && !introDrawn;

  useEffect(() => {
    graph.current?.focus({ preventScroll: true });
    return () => {
      cancelAnimationFrame(fitFrame.current);
      stopTravel.current();
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    let previous = 0;
    let holdUntil = 0;
    let holdTimer = 0;
    function sync() {
      frame = 0;
      if (!track.current) return;
      const { top, range } = geometry();
      const next = range > 0 ? clamp((window.scrollY - top) / range) * timelineEnd : 0;
      window.clearTimeout(holdTimer);
      if (next < slopeRestStart) holdUntil = 0;
      if (previous >= chapters[1].start && previous < slopeRestStart && next >= slopeRestStart) {
        holdUntil = performance.now() + 420;
      }
      const remaining = holdUntil - performance.now();
      if (next >= chapters[2].start && next < chapters[3].start && remaining > 0) {
        previous = slopeRestStart;
        setPosition(previous);
        setHint(false);
        holdTimer = window.setTimeout(queue, Math.ceil(remaining));
        return;
      }
      if (next === previous) return;
      previous = next;
      setPosition(next);
      setHint(false);
      if (next >= chapters[1].start) setIntroDrawn(false);
      // Ignore the last few pixels of a scroll that was already settling when he was called.
      if (Math.abs(next - doodlePosition.current) > .02) setDoodle(0);
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(sync);
    }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    sync();
    return () => {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      cancelAnimationFrame(frame);
      window.clearTimeout(holdTimer);
    };
  }, []);

  useEffect(() => {
    if (chapter.id === 'constants' || chapter.id === 'notes' || doodle) return;
    const timeout = window.setTimeout(() => setHint(true), idleTime);
    return () => window.clearTimeout(timeout);
  }, [chapter.id, position, doodle]);

  function geometry() {
    const element = track.current!;
    const viewport = element.firstElementChild?.clientHeight ?? window.innerHeight;
    return { top: element.getBoundingClientRect().top + window.scrollY, range: element.clientHeight - viewport };
  }

  function chapterTop(target: number) {
    const { top, range } = geometry();
    return top + Math.ceil((chapters[target].start + (target === 0 ? 0 : .025)) / timelineEnd * range);
  }

  function goTo(target: number) {
    stopTravel.current();
    window.scrollTo({ top: chapterTop(target), behavior: 'instant' });
  }

  /** Scroll through the erase chapter, so the first two curves erase on the way to the integrals. */
  function goToIntegrals() {
    const target = chapterIndex('integrate');
    stopTravel.current();
    stopTravel.current = travel(chapterTop(target), nextSectionTime);
  }

  function toggleDoodle() {
    setHint(false);
    if (doodle) {
      setDoodle(0);
      return;
    }
    doodlePosition.current = position;
    if (chapter.id === 'original') setIntroDrawn(true);
    setDoodle(++doodleRuns.current);
  }

  function moveConstants(to: ConstantsPair) {
    cancelAnimationFrame(fitFrame.current);
    if (reducedMotion()) {
      setValues(to);
      return;
    }
    const from = values;
    let start: number | undefined;
    function step(time: number) {
      start ??= time;
      const t = clamp((time - start) / fitTime);
      const ease = 1 - (1 - t) ** 3;
      setValues(t === 1 ? to : [from[0] + (to[0] - from[0]) * ease, from[1] + (to[1] - from[1]) * ease]);
      if (t < 1) fitFrame.current = requestAnimationFrame(step);
    }
    fitFrame.current = requestAnimationFrame(step);
  }

  function sketch(points: readonly Point[], done: boolean) {
    cancelAnimationFrame(fitFrame.current);
    setDoodle(0);
    setStroke(points);
    if (!done) {
      setStatus('drawing');
      return;
    }
    const fitted = fitConstants(points, model.secondIntegral(0, 0), model.xBounds);
    setStatus(fitted ? 'fitted' : 'short');
    if (fitted) moveConstants(fitted);
    else setStroke([]);
  }

  function clearSketch() {
    setStroke([]);
    setStatus('waiting');
    moveConstants(startValues);
  }

  return (
    <main className="story-track" ref={track}>
      <div className="story" data-chapter={chapter.id}>
        <div className="story__layout" ref={graph} role="region" aria-label={`${model.name} graph`} tabIndex={-1}>
          <Plot model={model} phase={chapter.id} progress={progress} intro={intro} c1={values[0]} c2={values[1]}
            analysis={analysis} doodle={doodle} stroke={stroke} drawing={status === 'drawing'} onSketch={sketch} />
        </div>
        <p className="sr-only" aria-live="polite">
          {[chapter.label, chapter.title, chapter.detail].map((text) => storyText(text, model)).join('. ')}
          {chapter.id === 'constants' && (status === 'fitted' || status === 'short') && ` ${fitMessage(model, status, values)}`}
        </p>
        {status !== 'drawing' && <DoodleButton active={doodle > 0} onClick={toggleDoodle} />}
        <button className="button button--square story-close" type="button" aria-label="Close graph" title="Close graph" onClick={onRestart}><Close /></button>
        {chapter.id === 'notes' && (
          <>
            <CurveNotes selected={analysis} onChange={setAnalysis} />
            <button className="button button--primary story-next" type="button" aria-label="Next: integrals" onClick={goToIntegrals}>
              Next <Arrow />
            </button>
          </>
        )}
        {chapter.id === 'constants' && (
          <>
            <Constants model={model} values={values} status={status} onClear={clearSketch} />
            <button className="button story-back" type="button" onClick={onRestart}>Start over</button>
          </>
        )}
        <Chapters model={model} position={position} index={index} onSelect={goTo} />
        {(hint || atStart) && !doodle && chapter.id !== 'constants' && chapter.id !== 'notes' && (
          <button type="button" className="button scroll-hint" onClick={() => window.scrollBy({ top: innerHeight * .72, behavior: reducedMotion() ? 'instant' : 'smooth' })}>
            Scroll to continue <Arrow direction="down" />
          </button>
        )}
      </div>
    </main>
  );
}
