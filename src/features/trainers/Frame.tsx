import { LightbulbIcon } from '@phosphor-icons/react';
import { createContext, use, useEffect, useRef, type ReactNode } from 'react';
import { Note, type Tone } from '@/ui/Note';

/** What is good to know before the first exercise of a round. */
export const Tip = createContext<string | undefined>(undefined);

/** Layout every exercise shares: content, and a bar at the bottom with the verdict and the one main action. */
export function Frame({ children, verdict, extra, action, wide = false }: {
  children: ReactNode;
  verdict?: { tone: Tone; text: string };
  extra?: ReactNode;
  action: ReactNode;
  wide?: boolean;
}) {
  const tip = use(Tip);
  const width = wide ? 'max-w-[66rem]' : 'max-w-[44rem]';
  return (
    <>
      <div className={`mx-auto w-full flex-1 px-4 pt-4 pb-10 sm:px-8 sm:pt-8 ${width}`}>
        {tip && <p className="mb-5 flex items-start gap-2 border-b border-line pb-4 text-muted"><LightbulbIcon size={20} aria-hidden className="mt-0.5 shrink-0" />{tip}</p>}
        {children}
      </div>
      <div className="sticky bottom-(--keyboard,0px) z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        <div className={`mx-auto flex w-full flex-wrap items-center justify-end gap-3 px-4 py-3 sm:px-8 ${width}`}>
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

/** Feedback that appears after checking. It scrolls itself into view, above the action bar. */
export function Explanation({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const calm = document.documentElement.dataset.input === 'keyboard' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    ref.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, []);
  return (
    <div ref={ref} className="reveal mt-6 scroll-mb-32 rounded-lg bg-info-soft p-4">
      {children}
    </div>
  );
}
