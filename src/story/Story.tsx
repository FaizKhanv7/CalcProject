import { useEffect, useRef, useState } from 'preact/hooks';

import type { Analysis } from '../math/curves';
import { originalHeight, originalSlope } from '../math/quintic';
import { Plot } from './Plot';
import { Chapters, Constants, CurveNotes } from './StoryControls';
import { chapters, clamp, readTimeline, slopeRestStart, timelineEnd } from './timeline';

const idleTime = 6700;

export function Story({ onRestart }: { onRestart: () => void }) {
  const track = useRef<HTMLElement>(null);
  const graph = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(0);
  const [draw, setDraw] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0);
  const [hint, setHint] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [values, setValues] = useState<readonly [number, number]>([0, 0]);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [c1, c2] = values;
  const { chapter, index, progress } = readTimeline(position);

  useEffect(() => {
    graph.current?.focus({ preventScroll: true });
    if (draw === 1) return;
    let frame: number;
    let start: number | undefined;
    function paint(time: number) {
      start ??= time;
      const elapsed = clamp((time - start - 200) / 4350);
      setDraw(elapsed);
      if (elapsed < 1) frame = requestAnimationFrame(paint);
    }
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, []);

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
    if ((chapter.id === 'original' && draw < 1) || chapter.id === 'constants' || (chapter.id === 'notes' && notesOpen)) return;
    const timeout = window.setTimeout(() => setHint(true), idleTime);
    return () => window.clearTimeout(timeout);
  }, [chapter.id, position, draw === 1, notesOpen]);

  function goTo(nextIndex: number) {
    const element = track.current;
    if (!element) return;
    const viewport = element.firstElementChild?.clientHeight ?? window.innerHeight;
    const range = element.clientHeight - viewport;
    const target = chapters[nextIndex].start + (nextIndex === 0 ? 0 : 0.025);
    const top = element.getBoundingClientRect().top + window.scrollY + Math.ceil((target / timelineEnd) * range);
    window.scrollTo({ top, behavior: 'instant' });
    setHint(false);
  }

  return (
    <main className="story-track" ref={track}>
      <div className="story" data-chapter={chapter.id}>
        <div className="story__layout" ref={graph} role="region" aria-label="Quintic function graph" tabIndex={-1}>
          <Plot phase={chapter.id} progress={progress} intro={position > 0.008 ? 1 : draw}
            c1={c1} c2={c2} analysis={analysis} />
        </div>
        <p className="sr-only" aria-live="polite">
          {chapter.label}. {chapter.title}. {chapter.detail}
          {chapter.id === 'constants' && c1 === originalSlope && c2 === originalHeight && ' The curves match.'}
        </p>
        {chapter.id === 'notes' && <CurveNotes open={notesOpen} onOpen={() => setNotesOpen(true)} selected={analysis} onChange={setAnalysis} />}
        {chapter.id === 'constants' && <Constants values={values} onChange={setValues} onRestart={onRestart} />}
        <Chapters position={position} index={index} onSelect={goTo} />
        {hint && chapter.id !== 'constants' && !(chapter.id === 'notes' && notesOpen) && (
          <button type="button" className="pill scroll-hint" onClick={() => window.scrollBy({ top: innerHeight * .72, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}>
            Scroll to continue <span aria-hidden="true">↓</span>
          </button>
        )}
      </div>
    </main>
  );
}
