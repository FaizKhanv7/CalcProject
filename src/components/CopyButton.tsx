import { useEffect, useState } from 'preact/hooks';
import { Check, Copy } from './icons';

/** The clipboard API needs https or localhost. Elsewhere, copy from a hidden text box. */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = document.createElement('textarea');
    box.value = text;
    box.style.cssText = 'position:fixed;opacity:0;user-select:text';
    document.body.append(box);
    box.select();
    const copied = document.execCommand('copy');
    box.remove();
    return copied;
  }
}

/** Kumo's small square button. A check mark replaces the icon for a moment after copying. */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [copies, setCopies] = useState(0);

  useEffect(() => {
    if (!copies) return;
    const timeout = window.setTimeout(() => setCopies(0), 1500);
    return () => window.clearTimeout(timeout);
  }, [copies]);

  return (
    <button className="copy" type="button" data-copied={copies > 0} aria-label={copies ? 'Copied' : label} title={copies ? 'Copied' : label}
      onClick={async () => { if (await copyText(text)) setCopies((count) => count + 1); }}>
      {copies ? <Check /> : <Copy />}
    </button>
  );
}
