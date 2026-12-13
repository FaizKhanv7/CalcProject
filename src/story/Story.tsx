import { useEffect, useRef, useState } from 'preact/hooks';

import type { Analysis } from '../math/curves';
import type { FunctionModel } from '../math/functions';
import { Plot } from './Plot';
import { analysisOptions, Chapters, Constants, CurveNotes, Player } from './StoryControls';
import { chapters, clamp, readTimeline, slopeRestStart, storyText, timelineEnd } from './timeline';

const idleTime = 6700;
const introSeconds = 4.35;
const introDelay = -.2 / introSeconds;
/** Rewinding this soon after a chapter starts goes to the previous one. */
const rewindGrace = 1.5;
const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Story({ model, onRestart }: { model: FunctionModel; onRestart: () => void }) {
  const startValues = [model.constants[0].start, model.constants[1].start] as const;
  const track = useRef<HTMLElement>(null);
  const graph = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(0);
  const [draw, setDraw] = useState(() => reducedMotion() ? 1 : 0);
  const [hint, setHint] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [values, setValues] = useState<readonly [number, number]>(startValues);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const [demo, setDemo] = useState(false);
  // Paused or skipped with the player's own buttons, so keep it on screen in the last chapter.
  const [held, setHeld] = useState(false);
  const drawn = useRef(draw || introDelay);
  const playhead = useRef(0);
  const expectedScroll = useRef<number | null>(null);
  const [c1, c2] = values;
  const { chapter, index, progress } = readTimeline(position);

  useEffect(() => {
    graph.current?.focus({ preventScroll: true });
  }, []);

  // Auto-scroll: draw the opening curve, then move the page along the same timeline manual scrolling uses.
  useEffect(() => {
    if (!playing) return;
    let previousTime: number | undefined;
    let previousRange = 0;
    playhead.current = scrollPosition();
    expectedScroll.current = null;

    function tick(time: number) {
      frame = requestAnimationFrame(tick);
      const seconds = Math.min(100, time - (previousTime ?? time)) / 1000;
      previousTime = time;
      const { top, range } = geometry();
      // Catches scrollbar drags, which fire no wheel, touch, or key event.
      if (expectedScroll.current !== null && range === previousRange && Math.abs(window.scrollY - expectedScroll.current) > 4) {
        interrupt();
        return;
      }
      previousRange = range;
      if (playhead.current < chapters[1].start && drawn.current < 1) {
        setIntro(Math.min(1, drawn.current + seconds / introSeconds));
        return;
      }
      if (playhead.current >= timelineEnd) {
        setDemo(true);
        return;
      }
      const { chapter, length } = readTimeline(playhead.current);
      playhead.current = Math.min(timelineEnd, playhead.current + seconds * length / chapter.seconds);
      expectedScroll.current = top + playhead.current / timelineEnd * range;
      window.scrollTo({ top: expectedScroll.current, behavior: 'instant' });

      const now = readTimeline(playhead.current);
      if (now.chapter.id === 'notes') {
        // Leave a moment before opening the panel, then give each analysis an equal share.
        const step = Math.floor((now.progress - .08) / .92 * analysisOptions.length);
        if (step >= 0) setNotesOpen(true);
        setAnalysis(analysisOptions[Math.min(step, analysisOptions.length - 1)]?.[0] ?? null);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (scrollKeys.has(event.key) && !(event.target as Element).closest('button, input')) interrupt();
    }
    let frame = requestAnimationFrame(tick);
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchmove', interrupt, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchmove', interrupt);
      window.removeEventListener('keydown', onKey);
      setDemo(false);
    };
  }, [playing]);

  useEffect(() => {
    let frame = 0;
    let previous = 0;
    let holdUntil = 0;
    let holdTimer = 0;
    function sync() {
      frame = 0;
      const element = track.current;
      if (!element) return;
      const viewport = element.firstElementChild?.clientHeight ?? window.innerHeight;
      const range = element.clientHeight - viewport;
      const next = range > 0 ? clamp(-element.getBoundingClientRect().top / range) * timelineEnd : 0;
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
    if (playing || chapter.id === 'constants' || (chapter.id === 'notes' && notesOpen)) return;
    const timeout = window.setTimeout(() => setHint(true), idleTime);
    return () => window.clearTimeout(timeout);
  }, [chapter.id, position, playing, notesOpen]);

  function geometry() {
    const element = track.current!;
    const viewport = element.firstElementChild?.clientHeight ?? window.innerHeight;
    return { top: element.getBoundingClientRect().top + window.scrollY, range: element.clientHeight - viewport };
  }

  function scrollPosition() {
    const { top, range } = geometry();
    return range > 0 ? clamp((window.scrollY - top) / range) * timelineEnd : 0;
  }

  function setIntro(value: number) {
    drawn.current = value;
    setDraw(clamp(value));
  }

  /** The reader took over: stop, and never leave the opening curve half drawn. */
  function interrupt() {
    setPlaying(false);
    setHeld(false);
    setIntro(1);
  }

  function goTo(nextIndex: number) {
    const { top, range } = geometry();
    const target = chapters[nextIndex].start + (nextIndex === 0 ? 0 : 0.025);
    playhead.current = target;
    expectedScroll.current = top + Math.ceil((target / timelineEnd) * range);
    window.scrollTo({ top: expectedScroll.current, behavior: 'instant' });
    setIntro(nextIndex === 0 && playing ? introDelay : 1);
    setHint(false);
    setDemo(false);
    setHeld(true);
  }

  function rewind() {
    const now = readTimeline(scrollPosition());
    const justStarted = now.progress * now.chapter.seconds < rewindGrace;
    goTo(justStarted ? Math.max(0, now.index - 1) : now.index);
  }

  function togglePlay() {
    setHint(false);
    setHeld(playing);
    setPlaying(!playing);
  }

  return (
    <main className="story-track" ref={track}>
      <div className="story" data-chapter={chapter.id}>
        <div className="story__layout" ref={graph} role="region" aria-label={`${model.name} graph`} tabIndex={-1}>
          <Plot model={model} phase={chapter.id} progress={progress} intro={position > 0.008 ? 1 : draw}
            c1={c1} c2={c2} analysis={analysis} />
        </div>
        <p className="sr-only" aria-live="polite">
          {[chapter.label, chapter.title, chapter.detail].map((text) => storyText(text, model)).join('. ')}
          {chapter.id === 'constants' && c1 === model.constants[0].answer && c2 === model.constants[1].answer && ' The curves match.'}
        </p>
        {chapter.id === 'notes' && <CurveNotes open={notesOpen} selected={analysis}
          onOpen={() => { interrupt(); setNotesOpen(true); }} onChange={(next) => { interrupt(); setAnalysis(next); }} />}
        {chapter.id === 'constants' && <Constants ranges={model.constants} values={values} auto={demo} onChange={setValues}
          onManual={interrupt} onComplete={interrupt} />}
        {chapter.id === 'constants' && !playing && !held ? (
          <button className="pill story-back" type="button" onClick={onRestart}><span aria-hidden="true">↶</span> Start over</button>
        ) : (
          <Player playing={playing} atEnd={index === chapters.length - 1} onToggle={togglePlay} onRewind={rewind}
            onSkip={() => goTo(Math.min(index + 1, chapters.length - 1))} />
        )}
        <Chapters model={model} position={position} index={index} onSelect={goTo} />
        {hint && !playing && chapter.id !== 'constants' && !(chapter.id === 'notes' && notesOpen) && (
          <button type="button" className="pill scroll-hint" onClick={() => window.scrollBy({ top: innerHeight * .72, behavior: reducedMotion() ? 'instant' : 'smooth' })}>
            Scroll to continue <span aria-hidden="true">↓</span>
          </button>
        )}
      </div>
    </main>
  );
}
