import { createContext, use, useEffect, useRef, type ReactNode } from 'react';
import { Note, type Tone } from '@/ui/Note';

/** What is good to know before the first exercise of a round. */
export const Tip = createContext<string | undefined>(undefined);

/** The bar at the bottom carries the verdict: soft green when right, ink when not. A wrong answer is never red. */
const bands: Record<Tone, string> = {
  right: 'border-good bg-good-soft',
  wrong: 'inverse border-transparent',
  info: 'border-ink bg-paper',
  error: 'border-bad bg-bad-soft',
};

/** Layout every exercise shares: content, and a band at the bottom with the verdict and the one main action. */
export function Frame({ children, verdict, extra, action, wide = false }: {
  children: ReactNode;
  verdict?: { tone: Tone; text: string };
  extra?: ReactNode;
  action: ReactNode;
  wide?: boolean;
}) {
  const tip = use(Tip);
  const width = wide ? 'max-w-[68rem]' : 'max-w-[40rem]';
  return (
    <>
      <div className="flex-1 px-5 pt-4 pb-10 md:px-8 md:pt-8 desk:px-12">
        <div className={`mx-auto ${width}`}>
          {tip && <p className="mb-6 text-muted">{tip}</p>}
          {children}
        </div>
      </div>
      <div className={`sticky bottom-(--keyboard,0px) z-10 border-t-[1.5px] px-5 pb-[env(safe-area-inset-bottom)] md:px-8 desk:px-12 ${bands[verdict?.tone ?? 'info']}`}>
        <div className={`mx-auto flex min-h-[4.5rem] flex-wrap items-center justify-end gap-3 py-3 ${width}`}>
          <div aria-live="polite" className="mr-auto font-semibold empty:absolute">
            {verdict && <Note tone={verdict.tone}>{verdict.text}</Note>}
          </div>
          {extra}
          {action}
        </div>
      </div>
    </>
  );
}

/** Feedback that appears after checking. It scrolls itself into view, above the band. */
export function Explanation({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const calm = document.documentElement.dataset.input === 'keyboard' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    ref.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, []);
  return (
    <div ref={ref} className="reveal mt-8 scroll-mb-32 border-t-[1.5px] border-ink pt-4">
      {children}
    </div>
  );
}
