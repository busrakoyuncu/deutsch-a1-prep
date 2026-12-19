import { useEffect, useRef } from 'react';

/**
 * For the left column of a home page: tells the column its own height,
 * so that the `rail` class can keep it in view whatever it holds.
 */
export function useRail() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rail = ref.current;
    if (!rail) return;
    const measure = () => rail.style.setProperty('--rail', `${rail.offsetHeight}px`);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(rail);
    return () => watch.disconnect();
  }, []);
  return ref;
}
