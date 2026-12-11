import { useEffect, useRef } from 'preact/hooks';
import { createLiquidGlass } from './nordify/liquid-glass';

export function GlassSurface({ delay = 0 }: { delay?: number }) {
  const host = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const surface = host.current;
    if (!surface) return;
    const preferences = matchMedia('(pointer: coarse), (prefers-reduced-transparency: reduce), (forced-colors: active), (prefers-contrast: more)');
    let glass: ReturnType<typeof createLiquidGlass> | undefined;
    let timer = 0;
    function setup() {
      window.clearTimeout(timer);
      glass?.destroy();
      glass = undefined;
      if (!surface || preferences.matches) return;
      timer = window.setTimeout(() => {
        if (!surface.isConnected) return;
        glass = createLiquidGlass(surface, {
          radius: surface.offsetHeight / 2,
          blur: 1.15,
          rim: 1.3,
          reflectStrength: 2.6,
          promote: false,
        });
      }, delay);
    }
    setup();
    preferences.addEventListener('change', setup);
    return () => {
      preferences.removeEventListener('change', setup);
      window.clearTimeout(timer);
      glass?.destroy();
    };
  }, [delay]);
  return <span className="glass__surface" aria-hidden="true"><span className="glass__host" data-lg-dark ref={host} /></span>;
}
