import { useEffect, useRef, useState } from 'preact/hooks';

import { Arrow, Close } from '../components/icons';
import type { Analysis } from '../math/curves';
import { fitConstants, type Point } from '../math/fit';
import type { FunctionModel } from '../math/functions';
import { DoodleButton } from './Doodle';
import { reducedMotion, travel } from './motion';
import { Plot } from './Plot';
import { Chapters, Constants, CurveNotes, fitMessage, type ConstantsPair, type FitStatus } from './StoryControls';
import { chapterIndex, chapters, clamp, derivativesEnd, drawEnd, readTimeline, screensPerUnit, sectionEnd, storyText, timelineEnd } from './timeline';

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
  /** Which doodle run is on the graph. Zero means he is sitting in his corner. */
  const [doodle, setDoodle] = useState(0);
  /** The integrals are locked until Next is pressed. After that, scrolling works both ways. */
  const [unlocked, setUnlocked] = useState(false);
  const doodleRuns = useRef(0);
  const doodlePosition = useRef(0);
  const fitFrame = useRef(0);
  const stopTravel = useRef(() => {});
  const { chapter, index, progress } = readTimeline(position);
  const atStart = position < .01;
  const end = unlocked ? timelineEnd : derivativesEnd;

  useEffect(() => {
    graph.current?.focus({ preventScroll: true });
    return () => {
      cancelAnimationFrame(fitFrame.current);
      stopTravel.current();
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    function sync() {
      frame = 0;
      if (!track.current) return;
      const next = Math.min(timelineEnd, Math.max(0, (window.scrollY - trackTop()) / unitHeight()));
      setPosition(next);
      setHint(false);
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
    };
  }, []);

  // The page has to grow before it can scroll there.
  useEffect(() => {
    if (unlocked) goToIntegrals();
  }, [unlocked]);

  useEffect(() => {
    if (chapter.id === 'constants' || chapter.id === 'notes' || doodle) return;
    const timeout = window.setTimeout(() => setHint(true), idleTime);
    return () => window.clearTimeout(timeout);
  }, [chapter.id, position, doodle]);

  const trackTop = () => track.current!.getBoundingClientRect().top + window.scrollY;
  const unitHeight = () => track.current!.firstElementChild!.clientHeight * screensPerUnit;
  const scrollFor = (at: number) => trackTop() + Math.ceil(at * unitHeight());
  const chapterTop = (target: number) => scrollFor(chapters[target].start + (target === 0 ? 0 : .025));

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
    // He draws the whole section, so the page goes to the end of it.
    const target = sectionEnd(position);
    stopTravel.current();
    doodlePosition.current = target;
    window.scrollTo({ top: scrollFor(target), behavior: 'instant' });
    setPosition(target);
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
    const fit = fitConstants(points, model.secondIntegral(0, 0), model.xBounds, model.yMax, window.innerWidth / window.innerHeight);
    setStatus(!fit ? 'short' : fit.alike ? 'fitted' : 'different');
    if (fit) moveConstants(fit.constants);
    else setStroke([]);
  }

  function clearSketch() {
    setStroke([]);
    setStatus('waiting');
    moveConstants(startValues);
  }

  return (
    <main className="story-track" ref={track} style={{ height: `${100 + end * screensPerUnit * 100}svh` }}>
      <div className="story" data-chapter={chapter.id}>
        <div className="story__layout" ref={graph} role="region" aria-label={`${model.name} graph`} tabIndex={-1}>
          <Plot model={model} phase={chapter.id} progress={progress} intro={clamp(progress / drawEnd)} c1={values[0]} c2={values[1]}
            analysis={analysis} doodle={doodle} onDoodleDone={() => setDoodle(0)} stroke={stroke} drawing={status === 'drawing'} onSketch={sketch} />
        </div>
        <p className="sr-only" aria-live="polite">
          {[chapter.label, chapter.title, chapter.detail].map((text) => storyText(text, model)).join('. ')}
          {chapter.id === 'constants' && status !== 'waiting' && status !== 'drawing' && ` ${fitMessage(model, status, values)}`}
        </p>
        {status !== 'drawing' && <DoodleButton active={doodle > 0} onClick={toggleDoodle} />}
        <button className="button button--square story-close" type="button" aria-label="Close graph" title="Close graph" onClick={onRestart}><Close /></button>
        <CurveNotes shown={chapter.id === 'notes' && !doodle} selected={analysis} onChange={setAnalysis} />
        <button className="button button--primary dock story-next" data-shown={chapter.id === 'notes' && !doodle} type="button" aria-label="Next: integrals"
          onClick={() => unlocked ? goToIntegrals() : setUnlocked(true)}>
          Next <Arrow />
        </button>
        <Constants shown={chapter.id === 'constants' && !doodle} model={model} values={values} status={status} onClear={clearSketch} />
        <Chapters model={model} position={position} index={index} last={unlocked ? chapters.length - 1 : chapterIndex('notes')} onSelect={goTo} />
        <button type="button" className="button dock scroll-hint" data-shown={(hint || atStart) && !doodle && chapter.id !== 'constants' && chapter.id !== 'notes'}
          onClick={() => window.scrollBy({ top: innerHeight * .72, behavior: reducedMotion() ? 'instant' : 'smooth' })}>
          Scroll to continue <Arrow direction="down" />
        </button>
      </div>
    </main>
  );
}
