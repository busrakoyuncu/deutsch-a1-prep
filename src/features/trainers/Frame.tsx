import { createContext, use, useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/ui/Button';
import { Mixed } from '@/ui/German';
import { Note, type Tone } from '@/ui/Note';
import { Sheet, widths } from '@/ui/Page';

/** What is good to know before the first exercise of a round. */
export const Tip = createContext<string | undefined>(undefined);

/**
 * Set inside a mock exam. While answering, nothing is checked and nothing is explained: the main button only moves on,
 * and `back` leads to the exercise before. When rating, a text that was written before is given its points.
 */
export const Exam = createContext<{ phase: 'answer' | 'rate'; back?: () => void } | undefined>(undefined);

/** True while an exercise is answered under exam conditions. */
export const useExam = (): boolean => use(Exam)?.phase === 'answer';

/** The bar at the bottom takes the colour of the verdict: soft green when right, ink when not. A wrong answer is never red. */
const bars: Record<Tone, string> = {
  right: 'bg-good-soft',
  wrong: 'inverse',
  info: 'bg-surface',
  error: 'bg-bad-soft',
};

/**
 * Layout every exercise shares: content, and a bar at the bottom with the verdict and the one main action.
 * The bar is a field of its own. It floats above the lower edge and never touches the sides of the screen.
 */
export function Frame({ children, verdict, extra, action, wide = false }: {
  children: ReactNode;
  /** "right" or "wrong" say that the answer was checked. Other tones only say how things stand. */
  verdict?: { tone: Tone; text: string };
  extra?: ReactNode;
  action: ReactNode;
  wide?: boolean;
}) {
  const { t } = useTranslation();
  const tip = use(Tip);
  const exam = use(Exam);
  const width = wide ? 'home' : 'read';
  const content = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLSpanElement>(null);
  const checked = verdict?.tone === 'right' || verdict?.tone === 'wrong';

  // A new exercise takes the focus, unless something in it already has it.
  // A screen reader reads on from its start, and Tab goes on from there instead of from the top of the page.
  useEffect(() => {
    if (!content.current?.contains(document.activeElement)) content.current?.focus({ preventScroll: true });
  }, []);

  // Checking switches off what was just used, so the focus would be lost. It goes to the main button, which leads on.
  useEffect(() => {
    if (checked) main.current?.querySelector<HTMLElement>('button, a')?.focus({ preventScroll: true });
  }, [checked]);

  return (
    <>
      <div className="flex-1 pt-4 pb-10 md:pt-8">
        <Sheet width={width}>
          <div ref={content} tabIndex={-1}>
            {tip && <p className="mb-6 text-muted"><Mixed text={tip} /></p>}
            {children}
          </div>
        </Sheet>
      </div>
      {/* Paper behind the bar, so that nothing scrolls past under it. On a phone the bar is wider than the text, so the letter keys and the button share one row. */}
      <div className="sticky bottom-(--keyboard,0px) z-10 bg-paper px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:px-8 md:pb-5 desk:px-12">
        <div className={`mx-auto flex min-h-18 flex-wrap items-center justify-end gap-2 rounded-card p-3 md:gap-3 ${widths[width]} ${bars[verdict?.tone ?? 'info']}`}>
          <div aria-live="polite" className="mr-auto pl-2 font-semibold empty:absolute">
            {verdict && <Note tone={verdict.tone}>{verdict.text}</Note>}
          </div>
          {exam?.back && <Button onClick={exam.back}>{t('common.back')}</Button>}
          {extra}
          <span ref={main} className="contents">{action}</span>
        </div>
      </div>
    </>
  );
}

/** Feedback that appears after checking. It scrolls itself into view, above the bar. */
export function Explanation({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const calm = document.documentElement.dataset.input === 'keyboard' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    ref.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, []);
  return (
    <div ref={ref} className="reveal mt-8 scroll-mb-32 rounded-row bg-surface p-4 md:p-5">
      {children}
    </div>
  );
}
