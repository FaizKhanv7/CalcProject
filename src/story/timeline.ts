import type { FunctionModel } from '../math/functions';

// `seconds` is how long auto-scroll spends on a chapter.
// storyText fills in {noun} and {name} for the chosen function.
export const chapters = [
  { id: 'original', start: 0, seconds: 2, title: 'The original curve', label: '{name}', detail: 'Watch the {noun} draw from left to right.' },
  { id: 'slope', start: 0.30, seconds: 11, title: 'Read the slope', label: 'First derivative', detail: 'The tangent’s slope on the {noun} becomes the height of the violet point at the same x.' },
  { id: 'bend', start: 1.55, seconds: 10, title: 'Watch the bend', label: 'Second derivative', detail: 'Take the slope of the violet curve. Its sign tells you which way the original bends.' },
  { id: 'notes', start: 2.85, seconds: 16, title: 'Read the clues', label: 'Curve analysis', detail: 'Open Curve analysis to see where the {noun} rises, falls, and changes concavity.' },
  { id: 'erase', start: 3.58, seconds: 5, title: 'Keep only the second derivative', label: 'Erase the first two curves', detail: 'Can you recover the {noun} from the second derivative alone?' },
  { id: 'integrate', start: 4.58, seconds: 9, title: 'Work backward', label: 'First antiderivative', detail: 'Use the second derivative as the slope of a new violet curve. Its starting height is free.' },
  { id: 'rebuild', start: 5.72, seconds: 9, title: 'Rebuild the {noun}', label: 'Second antiderivative', detail: 'Use the violet curve as the slope of the {noun} you’re drawing. This time, two constants affect the result.' },
  { id: 'constants', start: 6.95, seconds: 2, title: 'Make it match', label: 'Constants of integration', detail: 'The dashed line is the original. Adjust C₁ to set the slope at zero and C₂ to set the height.' },
] as const;

export const slopeDrawEnd = .8;
export const slopeRestStart = chapters[1].start + (chapters[2].start - chapters[1].start) * slopeDrawEnd;

export const timelineEnd = 7.36;
export type ChapterId = (typeof chapters)[number]['id'];

export const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function storyText(text: string, model: FunctionModel) {
  return text.replace('{noun}', model.noun).replace('{name}', model.name);
}

export function readTimeline(position: number) {
  const index = chapters.findIndex(({ start }) => position < start);
  const safeIndex = index === -1 ? chapters.length - 1 : Math.max(0, index - 1);
  const chapter = chapters[safeIndex];
  const next = chapters[safeIndex + 1];
  const length = (next?.start ?? timelineEnd) - chapter.start;
  const progress = clamp((position - chapter.start) / length);
  return { chapter, index: safeIndex, progress, length };
}
