import { useEffect, useRef, useState } from 'preact/hooks';
import { functions, type FunctionModel } from './math/functions';
import { Story } from './story/Story';

export default function App() {
  const [screen, setScreen] = useState<'picker' | 'wave' | 'story'>('picker');
  const [model, setModel] = useState<FunctionModel>(functions[0]);
  const picker = useRef<HTMLButtonElement>(null);
  const wave = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (screen !== 'wave') return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setScreen('story');
      return;
    }
    const timeout = window.setTimeout(() => setScreen('story'), 830);
    return () => window.clearTimeout(timeout);
  }, [screen]);

  function begin(choice: FunctionModel) {
    setModel(choice);
    window.scrollTo(0, 0);
    setScreen('wave');
  }

  function restart() {
    window.scrollTo(0, 0);
    setScreen('picker');
    requestAnimationFrame(() => picker.current?.focus({ preventScroll: true }));
  }

  if (screen === 'story') return <Story model={model} onRestart={restart} />;

  return (
    <main className="picker" aria-label="Choose a function">
      <h1 className="picker__title">Derivative<br />Detective</h1>
      <div className="picker__options" role="group" aria-label="Functions">
        {functions.map((choice, index) => (
          <button key={choice.id} className={index === 0 ? 'pill picker__primary' : 'pill'} ref={choice === model ? picker : undefined}
            type="button" onClick={() => begin(choice)} disabled={screen === 'wave'}>
            {choice.name.replace('function', 'Function')} <span aria-hidden="true">↗</span>
          </button>
        ))}
      </div>
      {screen === 'wave' && (
        <div className="ink-wave" ref={wave} aria-hidden="true" onAnimationEnd={(event) => {
          if (event.target === wave.current) setScreen('story');
        }}>
          <svg viewBox="0 0 1200 190" preserveAspectRatio="none">
            <path d="M0 115C166 115 179 49 315 35C470 19 534 114 682 113C866 111 942 146 1200 12V190H0Z" />
          </svg>
          <div className="ink-wave__fill" />
        </div>
      )}
    </main>
  );
}
