import type { FunctionModel } from '../math/functions';

// Positions are scroll distances. One unit is `screensPerUnit` screens tall.
// storyText fills in {noun} and {name} for the chosen function.
export const chapters = [
  { id: 'original', start: 0, title: 'The original curve', label: '{name}', detail: 'Scroll to draw the {noun} from left to right.' },
  { id: 'slope', start: 0.60, title: 'Draw the first derivative', label: 'First derivative', detail: 'The tangent\'s slope on the {noun} becomes the height of the violet point at the same x.' },
  { id: 'bend', start: 1.85, title: 'Draw the second derivative', label: 'Second derivative', detail: 'Take the slope of the violet curve. Its sign tells you which way the original bends.' },
  { id: 'notes', start: 3.15, title: 'Analyze the curve', label: 'Curve analysis', detail: 'Choose an analysis to see where the {noun} rises, falls or changes concavity.' },
  { id: 'erase', start: 3.50, title: 'Keep only the second derivative', label: 'Erase the first two curves', detail: 'Only the second derivative stays on the graph.' },
  { id: 'integrate', start: 4.50, title: 'Integrate once', label: 'First antiderivative', detail: 'Use the second derivative as the slope of a new violet curve. Its starting height is free.' },
  { id: 'rebuild', start: 5.64, title: 'Integrate again', label: 'Second antiderivative', detail: 'Use the violet curve as the slope of the {noun}. The result has two constants, C₁ and C₂.' },
  { id: 'constants', start: 6.87, title: 'Find C₁ and C₂', label: 'Constants of integration', detail: 'The dashed line is the original. Draw a curve and C₁ and C₂ change to match it.' },
] as const;

export type ChapterId = (typeof chapters)[number]['id'];
export const chapterIndex = (id: ChapterId) => chapters.findIndex((chapter) => chapter.id === id);

/** The opening curve and the slope curve finish drawing this far into their chapters, then rest. */
export const drawEnd = .8;

export const screensPerUnit = 1.7;
export const timelineEnd = 7.1;
/** The page stops here until Next is pressed. */
export const derivativesEnd = 3.35;

export const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function storyText(text: string, model: FunctionModel) {
  return text.replace('{noun}', model.noun).replace('{name}', model.name);
}

export function readTimeline(position: number) {
  const index = chapters.findIndex(({ start }) => position < start);
  const safeIndex = index === -1 ? chapters.length - 1 : Math.max(0, index - 1);
  const chapter = chapters[safeIndex];
  const length = (chapters[safeIndex + 1]?.start ?? timelineEnd) - chapter.start;
  return { chapter, index: safeIndex, progress: clamp((position - chapter.start) / length) };
}

/** Where the section around this position ends, with all its curves drawn. */
export const sectionEnd = (position: number) => position < chapters[chapterIndex('erase')].start ? derivativesEnd : timelineEnd;
