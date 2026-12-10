# The Derivative Detective

Interactive companion site for an AP Calculus AB/BC project on reconstructing functions from their first and second derivatives.

Built with Preact + TypeScript (Vite), KaTeX for math, and custom SVG graphs. No backend.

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

## Plotting and animation

The quintic and its integrals live in `src/math/quintic.ts`. The browser graphs use SVG, with pointer, tap, and keyboard tracing. The videos are separate, user-initiated Manim renders.

To regenerate the animation source videos with Manim Community 0.22.1:

```
python -m manim --resolution 3840,2160 --fps 60 animations/quintic.py Derivatives IntegratingTwice
```

The browser assets live in `public/animations/` and use the names `derivatives` and `integration`.
