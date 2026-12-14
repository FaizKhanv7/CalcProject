import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Arrow } from './components/icons';
import { MiniPlot } from './components/MiniPlot';
import { Tex } from './components/ui';
import { Hero } from './home/Hero';
import { Opening } from './home/Opening';
import { functions, type FunctionModel } from './math/functions';
import { reducedMotion } from './story/motion';
import { Story } from './story/Story';

export default function App() {
  const [screen, setScreen] = useState<'home' | 'story'>('home');
  const [model, setModel] = useState<FunctionModel>(functions[0]);
  /** Where the chosen card's graph was when it was clicked. Set only while the graph grows from there. */
  const [opening, setOpening] = useState<DOMRect | null>(null);
  const lastCard = useRef<HTMLButtonElement>(null);
  const returning = useRef(false);

  useLayoutEffect(() => {
    if (screen === 'story') window.scrollTo(0, 0);
    else if (returning.current) lastCard.current?.focus({ preventScroll: true });
  }, [screen]);

  function choose(choice: FunctionModel, card: HTMLElement) {
    if (opening) return;
    setModel(choice);
    if (reducedMotion()) setScreen('story');
    else setOpening(card.querySelector('.mini-plot')!.getBoundingClientRect());
  }

  function enterStory() {
    setOpening(null);
    setScreen('story');
  }

  function restart() {
    returning.current = true;
    setScreen('home');
  }

  if (screen === 'story') return <Story model={model} onRestart={restart} />;

  const chosen = functions.findIndex((choice) => choice === model);
  return (
    <main data-opening={opening !== null}>
      <Hero model={functions[0]} startAtEnd={returning.current}>
        <section className="picker" aria-labelledby="picker-title">
          <h2 id="picker-title">Choose a function</h2>
          <div className="picker__cards">
            {functions.map((choice, index) => (
              <button key={choice.id} className="layer-card card" type="button" ref={choice === model ? lastCard : undefined}
                style={{ '--away': Math.sign(index - chosen) }} onClick={(event) => choose(choice, event.currentTarget)}>
                <span className="layer-card__secondary">{choice.name} <Arrow /></span>
                <span className="layer-card__primary">
                  <MiniPlot model={choice} />
                  <Tex>{choice.equations.f}</Tex>
                </span>
              </button>
            ))}
          </div>
        </section>
      </Hero>
      {opening && <Opening model={model} from={opening} onDone={enterStory} />}
    </main>
  );
}
