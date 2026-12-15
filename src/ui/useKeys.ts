import { useLayoutEffect, useRef } from 'react';

type Handlers = Partial<Record<string, () => void>>;

/** Page-wide shortcuts. Typing in a field is never intercepted, and Enter on a button or link keeps its normal effect. */
export function useKeys(handlers: Handlers): void {
  const latest = useRef(handlers);
  // Layout effects, so that the keys already work when the screen appears.
  useLayoutEffect(() => {
    latest.current = handlers;
  });
  useLayoutEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.closest('textarea, select, [contenteditable], input:not([type=radio])')) return;
      if ((event.key === 'Enter' || event.key === ' ') && target.closest('button, a, summary')) return;
      const handler = latest.current[event.key];
      if (!handler) return;
      event.preventDefault();
      handler();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
