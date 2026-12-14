import type { FunctionModel } from '../math/functions';
import { curvePath, Grid, palette, ticksFor } from '../story/plane';

const width = 400;
const height = 250;
export const cardFrame = { left: 0, right: width, top: 0, bottom: height };

/** A still picture of a function. */
export function MiniPlot({ model }: { model: FunctionModel }) {
  return (
    <svg className="mini-plot" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <Grid model={model} frame={cardFrame} ticks={ticksFor(model, cardFrame)} />
      <path className="plot__curve" d={curvePath(model.f, model, cardFrame)} stroke={palette[0]} />
    </svg>
  );
}
