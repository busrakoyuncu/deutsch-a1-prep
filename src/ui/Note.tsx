import { CheckIcon, InfoIcon, WarningIcon, XIcon, type Icon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';

/** `wrong` is a wrong answer and stays ink. `error` is something that failed, and only that is red. */
export type Tone = 'right' | 'wrong' | 'info' | 'error';

const tones: Record<Tone, { Icon: Icon; text: string; box: string }> = {
  right: { Icon: CheckIcon, text: 'text-good', box: 'bg-good-soft' },
  wrong: { Icon: XIcon, text: 'text-ink', box: 'inverse' },
  info: { Icon: InfoIcon, text: 'text-muted', box: 'bg-surface' },
  error: { Icon: WarningIcon, text: 'text-bad', box: 'bg-bad-soft' },
};

/** One line of feedback: always an icon and words, never colour alone. */
export function Note({ tone, children, boxed = false }: { tone: Tone; children: ReactNode; boxed?: boolean }) {
  const { Icon, text, box } = tones[tone];
  return (
    <div role={tone === 'error' ? 'alert' : undefined} className={`flex items-start gap-2 ${boxed ? `reveal rounded-row p-4 ${box}` : ''}`}>
      <Icon size={20} weight="bold" className={`mt-0.5 shrink-0 ${text}`} aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
