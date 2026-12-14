/**
 * Glyph Portal © 2026 Christian Katzmann. MIT.
 * Origin: UsefulPortal.astro on https://ktzm.dk → UsefulPortal.tsx → ClarityPortal.tsx.
 * A scroll-driven camera through live type. Keep this notice with copies.
 *
 * Changed for this site: the type is a fixed outline, so there is no font or canvas measuring.
 * The camera ends in the dot of an i, and graph paper shows through the letters.
 */
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Arrow } from '../components/icons';
import type { FunctionModel } from '../math/functions';
import { reducedMotion, smooth, travel } from '../story/motion';
import { curvePath, Grid, palette, ticksFor } from '../story/plane';
import { clamp } from '../story/timeline';
import { titleBounds, titleDot, titlePath } from './titlePath';

/** Scroll distance of the zoom, in screens. `.hero__content` in styles.css uses the same number. */
const screens = 2.4;
const startTime = 2600;
const presentation = 'https://canva.link/4dl0sva2ctsvu6k';
/** The camera is inside the dot by this point, and the rest of the scroll brings up the content. */
const cameraEnd = .78;
const titleMiddle = { x: titleBounds.x + titleBounds.width / 2, y: titleBounds.y + titleBounds.height / 2 };

export function Hero({ model, startAtEnd, children }: {
  model: FunctionModel; startAtEnd: boolean; children: ComponentChildren;
}) {
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const clip = useRef<SVGPathElement>(null);
  const outline = useRef<SVGPathElement>(null);
  const scene = useRef<SVGGElement>(null);
  const stopTravel = useRef(() => {});
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const frame = { left: 0, right: width, top: 0, bottom: height };
  const graph = useMemo(() => width > 0 && (
    <>
      <g className="hero__grid"><Grid model={model} frame={frame} ticks={ticksFor(model, frame)} /></g>
      <g className="hero__curves">
        {[model.f2, model.f1, model.f].map((fn, index) => (
          <path key={index} className="plot__curve" d={curvePath(fn, model, frame)} stroke={palette[2 - index]} />
        ))}
      </g>
    </>
  ), [model, width, height]);

  useLayoutEffect(() => {
    const element = pin.current!;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
      stopTravel.current();
    };
  }, []);

  useLayoutEffect(() => {
    if (startAtEnd) window.scrollTo({ top: endOfZoom(), behavior: 'instant' });
  }, []);

  useLayoutEffect(() => {
    if (!width) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const startScale = Math.min(width * .88 / titleBounds.width, height * .52 / titleBounds.height);
    const titleY = height * .43;
    // The dot is a square, so this covers the corners of the screen with a little to spare.
    const endScale = Math.max(width, height) / titleDot.radius / 2 * 1.2;
    section.current!.style.setProperty('--title-width', `${titleBounds.width * startScale}px`);
    section.current!.style.setProperty('--title-bottom', `${titleY + titleBounds.height * startScale / 2}px`);
    let queued = 0;

    function paint() {
      queued = 0;
      const progress = motion.matches ? 0 : clamp(-section.current!.getBoundingClientRect().top / (height * screens));
      const t = clamp(progress / cameraEnd);
      const eased = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      const scale = startScale * (endScale / startScale) ** eased;
      // Aim at the dot in step with the zoom, so it crosses the screen in a straight line.
      const aim = (1 / scale - 1 / startScale) / (1 / endScale - 1 / startScale);
      const x = titleMiddle.x + (titleDot.x - titleMiddle.x) * aim;
      const y = titleMiddle.y + (titleDot.y - titleMiddle.y) * aim;
      const roll = -4 * smooth(.06, .5, t) * (1 - smooth(.62, .92, t));
      const camera = `translate(${width / 2} ${titleY + (height / 2 - titleY) * eased}) scale(${scale}) rotate(${roll}) translate(${-x} ${-y})`;
      clip.current!.setAttribute('transform', camera);
      outline.current!.setAttribute('transform', camera);
      outline.current!.setAttribute('stroke-width', String(1.5 / scale));
      // Stop clipping once the dot covers the whole screen.
      scene.current!.setAttribute('clip-path', t < 1 ? 'url(#title-clip)' : 'none');

      const style = section.current!.style;
      const caption = 1 - smooth(.01, .14, progress);
      const content = motion.matches ? 1 : smooth(.76, .92, progress);
      style.setProperty('--ink', `${100 - 100 * smooth(.08, .42, progress)}%`);
      style.setProperty('--paper', `${100 * smooth(.66, .86, progress)}%`);
      style.setProperty('--grid', String(smooth(.12, .42, progress) * (1 - smooth(.7, .88, progress))));
      style.setProperty('--curves', String(1 - smooth(.7, .88, progress)));
      style.setProperty('--outline', String(smooth(.1, .36, progress)));
      style.setProperty('--caption', String(caption));
      style.setProperty('--content', String(content));
      section.current!.dataset.at = caption > .5 ? 'title' : content > .5 ? 'content' : 'zoom';
    }
    const queue = () => { queued ||= requestAnimationFrame(paint); };
    paint();
    window.addEventListener('scroll', queue, { passive: true });
    motion.addEventListener('change', queue);
    return () => {
      cancelAnimationFrame(queued);
      window.removeEventListener('scroll', queue);
      motion.removeEventListener('change', queue);
    };
  }, [width, height]);

  function endOfZoom() {
    const content = section.current!.lastElementChild!;
    return content.getBoundingClientRect().top + window.scrollY;
  }

  function start() {
    stopTravel.current();
    stopTravel.current = travel(endOfZoom(), startTime);
  }

  return (
    <section className="hero" ref={section} data-at="title" data-still={reducedMotion()}>
      <div className="hero__pin" ref={pin}>
        <h1 className="sr-only">Derivative Detective</h1>
        <svg className="hero__art" viewBox={`0 0 ${width || 1} ${height || 1}`} aria-hidden="true">
          <defs><clipPath id="title-clip"><path ref={clip} d={titlePath} /></clipPath></defs>
          <g ref={scene} clip-path="url(#title-clip)">
            <rect className="hero__paper" width={width} height={height} />
            {graph}
          </g>
          <path className="hero__outline" ref={outline} d={titlePath} />
        </svg>
        <div className="hero__caption">
          <div>
            <button className="button button--primary button--large" type="button" onClick={start}>Start <Arrow direction="down" /></button>
            <a className="button button--large" href={presentation} target="_blank" rel="noreferrer">View presentation <Arrow direction="upRight" /></a>
          </div>
          <p>AP Calculus AB/BC project</p>
        </div>
      </div>
      <div className="hero__content">{children}</div>
    </section>
  );
}
