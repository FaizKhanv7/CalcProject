# The Derivative Detective

Interactive companion site for an AP Calculus AB/BC project on reconstructing functions from their first and second derivatives.

Built with React + TypeScript (Vite), KaTeX for math, and custom SVG graphs. No backend.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:5173.

## Build a static copy

```
npm run build
```

The finished site is in `dist/`. Because it uses relative paths, you can host that folder anywhere (GitHub Pages, Netlify, a school web server).

## Where things live

- `src/math/cases.ts` holds the four case files. Case #1's critical and inflection points are computed numerically at load time (scan + bisection in `src/math/numeric.ts`), so the displayed values always match the functions.
- `src/components/Graph.tsx` is the shared SVG graph (grid, axes, key points, tracing, panning).
- `src/sections/` has one file per page section.
