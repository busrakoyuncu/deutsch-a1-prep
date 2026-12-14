import { CheckCircleIcon, InfoIcon, XCircleIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';

export type Tone = 'right' | 'wrong' | 'info';

const tones = {
  right: { Icon: CheckCircleIcon, text: 'text-good', soft: 'bg-good-soft' },
  wrong: { Icon: XCircleIcon, text: 'text-bad', soft: 'bg-bad-soft' },
  info: { Icon: InfoIcon, text: 'text-info', soft: 'bg-info-soft' },
} as const;

/** One line of feedback: always an icon and words, never colour alone. */
export function Note({ tone, children, boxed = false }: { tone: Tone; children: ReactNode; boxed?: boolean }) {
  const { Icon, text, soft } = tones[tone];
  return (
    <div className={`flex items-start gap-2 ${boxed ? `reveal rounded-lg p-3 ${soft}` : ''}`}>
      <Icon size={22} weight="fill" className={`mt-0.5 shrink-0 ${text}`} aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
