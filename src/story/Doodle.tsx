import { useEffect, useLayoutEffect, useMemo, useState } from 'preact/hooks';
import type { Fn } from '../math/numeric';
import { reducedMotion } from './motion';
import { clamp } from './timeline';

/** Poses change 12 times a second, like a flip book, while his position moves smoothly. */
const poseTime = 1000 / 12;
const runPoses = 8;
const curveTime = 3000;
const hopTime = 480;
const arriveTime = 750;
/** How far past the ends of a curve he runs, so he can leave one side and come back on the other. */
const runway = 90;

// ---------------------------------------------------------------- running

/** One curve for him to draw, between two x values. `share` is how much of the visible curve that is. */
export interface DoodleStage { index: number; fn: Fn; from: number; to: number; share: number }

export interface DoodleGuide {
  run: number;
  stages: DoodleStage[];
  /** Position in `stages`. */
  stage: number;
  x: number;
  /** Pixels past the end of the curve, or before the start when negative. */
  lead: number;
  /** He hops from his corner to the first curve, then runs along each one. */
  mode: 'run' | 'hop';
  /** Progress through the hop. */
  t: number;
  frame: number;
}

type Project = (x: number, y: number) => readonly [number, number];

export function useDoodle(run: number, plan: () => DoodleStage[], project: Project, onDone: () => void) {
  const [guide, setGuide] = useState<DoodleGuide | null>(null);

  useLayoutEffect(() => {
    if (!run) {
      setGuide(null);
      return;
    }
    const stages = plan();
    if (!stages.length || reducedMotion()) {
      onDone();
      return;
    }
    const tracks = stages.map((stage, order) => {
      const count = 240;
      let length = 0;
      let before = project(stage.from, stage.fn(stage.from));
      const lengths = [0];
      for (let step = 1; step <= count; step++) {
        const x = stage.from + (stage.to - stage.from) * step / count;
        const point = project(x, stage.fn(x));
        length += Math.hypot(point[0] - before[0], point[1] - before[1]);
        lengths.push(length);
        before = point;
      }
      const speed = length / Math.max(900, curveTime * stage.share);
      return { ...stage, lengths, length, speed, time: (length + runway + (order ? runway : 0)) / speed };
    });
    const runTime = tracks.reduce((sum, track) => sum + track.time, 0);

    function at(elapsed: number): DoodleGuide {
      const frame = Math.floor(elapsed / poseTime);
      if (elapsed < hopTime) return { run, stages, stage: 0, x: stages[0].from, lead: -1, mode: 'hop', t: elapsed / hopTime, frame };
      elapsed -= hopTime;
      let stage = 0;
      while (elapsed >= tracks[stage].time) elapsed -= tracks[stage++].time;
      const { lengths, length, speed, from, to } = tracks[stage];
      const distance = elapsed * speed - (stage ? runway : 0);
      let x = distance < 0 ? from : to;
      if (distance > 0 && distance < length) {
        const step = lengths.findIndex((value) => value >= distance);
        const t = step - 1 + (distance - lengths[step - 1]) / (lengths[step] - lengths[step - 1]);
        x = from + (to - from) * t / (lengths.length - 1);
      }
      return { run, stages, stage, x, lead: distance < 0 ? distance : Math.max(0, distance - length), mode: 'run', t: 0, frame };
    }

    let start: number | undefined;
    function tick(time: number) {
      start ??= time;
      if (time - start >= hopTime + runTime) {
        onDone();
        return;
      }
      setGuide(at(time - start));
      frame = requestAnimationFrame(tick);
    }
    setGuide(at(0));
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run]);

  return guide?.run === run ? guide : null;
}

// ---------------------------------------------------------------- sketching

type Point = readonly [number, number];
type Random = () => number;

function seeded(seed: number): Random {
  let state = seed * 0x9e3779b1 | 0;
  return () => {
    state = state + 0x6d2b79f5 | 0;
    let mixed = Math.imul(state ^ state >>> 15, 1 | state);
    mixed = mixed + Math.imul(mixed ^ mixed >>> 7, 61 | mixed) ^ mixed;
    return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296;
  };
}

/** A curve through roughly these points, as if drawn by hand. Each call wobbles differently. */
function rough(points: readonly Point[], random: Random, wobble = 1.5) {
  const loose = points.map(([x, y]): Point => [x + (random() - .5) * 2 * wobble, y + (random() - .5) * 2 * wobble]);
  const text = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  let path = `M${text(loose[0])}`;
  if (loose.length === 2) {
    const bend: Point = [(loose[0][0] + loose[1][0]) / 2 + (random() - .5) * 3 * wobble, (loose[0][1] + loose[1][1]) / 2 + (random() - .5) * 3 * wobble];
    return `${path}Q${text(bend)} ${text(loose[1])}`;
  }
  for (let index = 1; index < loose.length - 1; index++) {
    const ahead = loose[index + 1];
    const end: Point = index === loose.length - 2 ? ahead : [(loose[index][0] + ahead[0]) / 2, (loose[index][1] + ahead[1]) / 2];
    path += `Q${text(loose[index])} ${text(end)}`;
  }
  return path;
}

/** A pencil circle: a bit more than one lap, so the ends overlap. */
function scribbledCircle(x: number, y: number, radius: number, random: Random, wobble = 1.1) {
  const start = -1.9 + random() * .5;
  return rough(Array.from({ length: 15 }, (_, index): Point => {
    const angle = start + index / 13 * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  }), random, wobble);
}

function Head({ x, y, radius, random, blink, mouth }: {
  x: number; y: number; radius: number; random: Random; blink?: boolean; mouth: 'smile' | 'open';
}) {
  const r = radius;
  const eyes: Point[] = [[x + r * .12, y - r * .12], [x + r * .62, y - r * .12]];
  const tufts = [-2.75, -2.3, -1.85, -1.4].map((angle, index): Point[] => {
    const reach = r * (index % 2 ? 1.5 : 1.38);
    return [
      [x + Math.cos(angle) * r * .9, y + Math.sin(angle) * r * .9],
      [x + Math.cos(angle - .22) * reach, y + Math.sin(angle - .22) * reach],
    ];
  });
  return (
    <>
      <path className="doodle__fill" d={`M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`} />
      <path className="doodle__line" d={scribbledCircle(x, y, r, random) + tufts.map((tuft) => rough(tuft, random, 1)).join('')} />
      <path className="doodle__line doodle__line--light" d={scribbledCircle(x, y, r * 1.03, random, 1.7) + scribbledCircle(x, y, r * .97, random, 1.5)} />
      <path className="doodle__line" d={eyes.map(([eyeX, eyeY]) => blink
        ? rough([[eyeX - r * .12, eyeY], [eyeX + r * .12, eyeY]], random, .4)
        : rough([[eyeX, eyeY - r * .13], [eyeX, eyeY + r * .13]], random, .4)).join('')} />
      <path className="doodle__line doodle__line--light" d={mouth === 'open'
        ? scribbledCircle(x + r * .4, y + r * .42, r * .18, random, .4)
        : rough([[x + r * .02, y + r * .34], [x + r * .38, y + r * .58], [x + r * .7, y + r * .3]], random, .5)} />
    </>
  );
}

// ---------------------------------------------------------------- the figure

const thigh = 20;
const shin = 21;
const torso = 27;
const headRadius = 14;

/** Joint angles in radians. Zero hangs straight down and positive swings forward. */
interface Pose {
  legs: readonly (readonly [swing: number, knee: number])[];
  lean: number;
  lift: number;
  /** Hand position from the shoulder. The first hand holds the pencil. */
  hands: readonly [Point, Point];
  pencil: { tip: Point; end: Point };
  mouth: 'smile' | 'open';
  blink?: boolean;
}

type Mode = DoodleGuide['mode'] | 'sit';

function poseFor(mode: Mode, frame: number): Pose {
  if (mode === 'run') {
    const phase = frame % runPoses / runPoses * Math.PI * 2;
    const leg = (angle: number) => [.2 + Math.cos(angle) * .85, .2 + Math.max(0, -Math.sin(angle)) * 1.5] as const;
    const swing = Math.cos(phase);
    return {
      legs: [leg(phase), leg(phase + Math.PI)],
      lean: .24,
      lift: Math.abs(swing) * 5,
      hands: [[-16, 20 + swing * 2], [15 + swing * 9, 10 - swing * 8]],
      pencil: { tip: [-25, 1], end: [-5, -55] },
      mouth: 'open',
    };
  }
  if (mode === 'hop') {
    return {
      legs: [[1.1, 1.5], [-.2, 1]], lean: .1, lift: 0, hands: [[-15, -22], [18, -20]],
      pencil: { tip: [-32, -78], end: [-12, -126] }, mouth: 'open',
    };
  }
  // Sitting back on one hand, with the pencil stuck in the ground behind him.
  const beat = frame % 144;
  const breath = Math.sin(frame / 18 * Math.PI) * .05;
  const tap = beat > 60 && beat < 100 ? Math.max(0, Math.sin(frame * 1.05)) * .3 : 0;
  const wave = beat > 6 && beat < 30;
  return {
    legs: [[2.55, 1.89], [1.75, .35 - tap]],
    lean: -.42 + breath * .5,
    lift: 1,
    hands: [[-15, 20], wave ? [17 + Math.sin(frame * 1.3) * 5, -20] : [20, 4 + breath * 12]],
    pencil: { tip: [-35, 0], end: [-40, -62] },
    mouth: 'smile',
    blink: beat === 40 || beat === 41 || beat === 88 || beat === 120,
  };
}

/** Local units: feet at the origin, about 100 tall, facing right. */
function Figure({ mode, frame }: { mode: Mode; frame: number }) {
  return useMemo(() => {
    const random = seeded(frame + 1);
    const pose = poseFor(mode, frame);
    const legs = pose.legs.map(([swing, knee]) => {
      const kneeAt: Point = [Math.sin(swing) * thigh, Math.cos(swing) * thigh];
      const lower = swing - knee;
      const foot: Point = [kneeAt[0] + Math.sin(lower) * shin, kneeAt[1] + Math.cos(lower) * shin];
      const toe: Point = [foot[0] + Math.cos(lower) * 8, foot[1] - Math.sin(lower) * 8];
      return [kneeAt, foot, toe];
    });
    // Put the lowest foot on the line, whatever the legs are doing.
    const hipY = -Math.max(...legs.flat().map(([, y]) => y)) - pose.lift;
    const hip: Point = [0, hipY];
    const neck: Point = [Math.sin(pose.lean) * torso, hipY - Math.cos(pose.lean) * torso];
    const shoulder: Point = [neck[0] * .85, neck[1] + 4];
    const limbs: Point[][] = [
      [hip, [(hip[0] + neck[0]) / 2 - 1.5, (hip[1] + neck[1]) / 2], neck],
      // A doubled point bends more sharply, so his raised knee shows when he sits.
      ...legs.map(([knee, foot, toe]): Point[] => [hip, ...Array(mode === 'sit' ? 2 : 1).fill([knee[0], hipY + knee[1]]), [foot[0], hipY + foot[1]], [toe[0], hipY + toe[1]]]),
      ...pose.hands.map(([x, y], index): Point[] => [
        shoulder, [shoulder[0] + x * .5 + (index ? -3 : -5), shoulder[1] + y * .5 + 6], [shoulder[0] + x, shoulder[1] + y],
      ]),
    ];
    const flutter = mode === 'run' ? Math.sin(frame * 1.7) * 5 : mode === 'hop' ? -10 : Math.sin(frame * .35) * 1.5;
    const drop = mode === 'run' ? 3 : mode === 'hop' ? -8 : 19;
    const reach = mode === 'sit' ? 11 : 27;
    const scarf: Point[] = [
      [neck[0] + 6, neck[1] + 1], [neck[0] - 4, neck[1] + 3],
      [neck[0] - reach * .6, neck[1] + drop * .6 + flutter], [neck[0] - reach, neck[1] + drop - flutter],
    ];
    const { tip, end } = pose.pencil;
    const length = Math.hypot(end[0] - tip[0], end[1] - tip[1]);
    const along: Point = [(end[0] - tip[0]) / length, (end[1] - tip[1]) / length];
    const edge = (distance: number, side: number): Point => [tip[0] + along[0] * distance - along[1] * side, tip[1] + along[1] * distance + along[0] * side];
    const pencilBody = [edge(9, 3.4), edge(length, 3.4), edge(length, -3.4), edge(9, -3.4)];
    const draw = (wobble: number) => limbs.map((limb) => rough(limb, random, wobble)).join('');
    const line = draw(1.3);
    return (
      <>
        <path className="doodle__halo" d={line} />
        <path className="doodle__pencil" d={`M${pencilBody.map((point) => point.map((value) => (value + (random() - .5) * 1.4).toFixed(1)).join(' ')).join('L')}Z`} />
        <path className="doodle__line doodle__line--light" d={rough([edge(9, 3.4), edge(0, 0), edge(9, -3.4)], random, .4)} />
        <path className="doodle__line" d={line} />
        <path className="doodle__line doodle__line--light" d={draw(2.6) + draw(1.9)} />
        <Head x={neck[0] + 3} y={neck[1] - headRadius + 1} radius={headRadius} random={random} blink={pose.blink} mouth={pose.mouth} />
        <path className="doodle__scarf" d={[0, 1, 2, 3].map((strand) => rough(scarf.map(([x, y]): Point => [x, y + strand * 1.5 - 2]), random, 1.3)).join('')} />
      </>
    );
  }, [mode, frame]);
}

export interface Place { x: number; y: number; angle: number }

/** His corner, at the bottom left of the graph, and how large he is there. */
export interface Corner { x: number; y: number; scale: number }

export function doodleCorner(width: number, height: number, left: number, bottom: number): Corner {
  const scale = Math.min(150, Math.max(62, Math.min(height / 8.5, width / 5.5))) / 100;
  return { x: left + 46 * scale, y: bottom, scale };
}

function hopBetween(from: Place, to: Place, t: number, scale: number): Place {
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 60 * scale,
    angle: from.angle * (1 - t) ** 2 + to.angle * t * t,
  };
}

/** Where he is while drawing. */
export function doodlePlace(guide: DoodleGuide, project: Project, corner: Corner): Place {
  const stage = guide.stages[guide.stage];
  const reach = Math.max(1e-6, (stage.to - stage.from) * .006);
  const [beforeX, beforeY] = project(guide.x - reach, stage.fn(guide.x - reach));
  const [afterX, afterY] = project(guide.x + reach, stage.fn(guide.x + reach));
  const angle = Math.atan2(afterY - beforeY, afterX - beforeX);
  const [x, y] = project(guide.x, stage.fn(guide.x));
  if (guide.mode === 'hop') return hopBetween({ ...corner, angle: 0 }, { x, y, angle }, guide.t, corner.scale);
  return { x: x + Math.cos(angle) * guide.lead, y: y + Math.sin(angle) * guide.lead, angle };
}

/** He has finished the last curve and run off the graph. */
export const hasLeft = (guide: DoodleGuide) => guide.stage === guide.stages.length - 1 && guide.lead > 0;

export function DoodleGuy({ place: { x, y, angle }, scale, mode, frame }: { place: Place; scale: number; mode: Mode; frame: number }) {
  return (
    <g className="doodle" data-mode={mode} aria-hidden="true"
      transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(angle * 180 / Math.PI).toFixed(2)}) scale(${scale.toFixed(3)})`}>
      <Figure mode={mode} frame={frame} />
    </g>
  );
}

/** Not drawing. He hops back from wherever he was, or runs in from the left, then sits down. */
export function RestingDoodle({ from, corner }: { from: Place | null; corner: Corner }) {
  const [start] = useState(from);
  const [{ t, frame }, setState] = useState({ t: reducedMotion() ? 1 : 0, frame: 0 });

  useEffect(() => {
    if (reducedMotion()) return;
    const began = performance.now();
    let shown = -1;
    function tick() {
      const elapsed = performance.now() - began;
      const t = clamp(elapsed / (start ? hopTime : arriveTime));
      const frame = Math.floor(elapsed / poseTime);
      // Once he is sitting, only the pose changes.
      if (t < 1 || frame !== shown) setState({ t, frame });
      if (t === 1) shown = frame;
      request = requestAnimationFrame(tick);
    }
    let request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, []);

  const seat: Place = { x: corner.x, y: corner.y, angle: 0 };
  const outside: Place = { ...seat, x: -70 * corner.scale };
  const place = start ? hopBetween(start, seat, t, corner.scale) : { ...seat, x: outside.x + (seat.x - outside.x) * t };
  return <DoodleGuy place={place} scale={corner.scale} mode={t === 1 ? 'sit' : start ? 'hop' : 'run'} frame={frame} />;
}

// ---------------------------------------------------------------- the button

export function DoodleButton({ active, onClick }: { active: boolean; onClick: () => void }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (reducedMotion()) return;
    const interval = window.setInterval(() => setFrame((value) => (value + 1) % 60), 170);
    return () => window.clearInterval(interval);
  }, []);
  const random = seeded(frame + 400);
  const outline = () => rough([
    [12, 4], [50, 3], [94, 4], [110, 5], [113, 12], [113, 28], [112, 42], [104, 46], [60, 47], [12, 46], [4, 43], [3, 28], [4, 10], [8, 4], [20, 3],
  ], random, 1);
  return (
    <button className="doodle-button" type="button" aria-pressed={active}
      aria-label={active ? 'Stop the doodle guy' : 'Draw every curve in this section'} onClick={onClick}>
      <svg viewBox="0 0 116 50" width="116" height="50" aria-hidden="true">
        <path className="doodle-button__paper" d="M12 4H106L113 12V42L105 47H11L4 42V10Z" />
        <path className="doodle__line" d={outline()} />
        <path className="doodle__line doodle__line--light" d={outline()} />
        <Head x={29} y={28} radius={12} random={random} blink={frame % 22 === 9} mouth={active ? 'open' : 'smile'} />
        <text x="51" y="32">{active ? 'Stop' : 'Draw'}</text>
      </svg>
    </button>
  );
}
