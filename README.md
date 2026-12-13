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

The three functions (the quintic, `x³ − 3x`, and `sin x`) live in `src/math/functions.ts`, along with their derivatives, antiderivatives, graph bounds, and slider ranges. To add another, define it there and add it to `functions`. The lesson uses one scroll timeline to draw SVG curves on a shared coordinate plane. Polynomial derivatives and antiderivatives are computed from the coefficients. The graph supports pointer, touch, and keyboard inspection.

The story scrolls itself, with rewind, pause, and skip buttons at the bottom left. Start over takes their place at the end. Scrolling by hand pauses it. Each chapter's pace is its `seconds` value in `src/story/timeline.ts`. With reduced motion turned on, it waits for you to press play.

To regenerate the animation source videos with Manim Community 0.22.1:

```
python -m manim --resolution 3840,2160 --fps 60 animations/quintic.py Derivatives IntegratingTwice
```

The browser assets live in `public/animations/` and use the names `derivatives` and `integration`.

The curve reveal and glass disclosure adapt [SmoothUI SVG Draw on Scroll](https://smoothui.dev/docs/components/svg-draw-on-scroll) and [Morph Surface](https://smoothui.dev/docs/components/morph-surface). See the [SmoothUI MIT license](public/licenses/smoothui.txt).

The dock uses the [SmoothUI Gooey Filter](https://smoothui.dev/docs/components/gooey-filter) and [Nordify CSS Liquid Glass](https://github.com/nordify/css-liquid-glass/tree/00cfe6f9b15b72211853f190206bec6493907454/src/glass). The three vendored Nordify files are covered by its [MIT license](public/licenses/nordify-liquid-glass.txt). Chromium desktop supports refraction. Other browsers and touch devices use a neutral frosted material.
