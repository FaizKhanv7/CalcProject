import katex from 'katex';
import { useMemo } from 'preact/hooks';
/** Render a LaTeX string with KaTeX. */
export function Tex({ children, block, className }: { children: string; block?: boolean; className?: string }) {
  const html = useMemo(
    () => katex.renderToString(children, { displayMode: !!block, throwOnError: false, strict: false }),
    [children, block],
  );
  return (
    <span
      className={`tex ${block ? 'tex--block' : ''} ${className ?? ''}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
