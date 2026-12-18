import type { ComponentProps } from 'react';

const looks = {
  primary: 'h-12 bg-ink px-5 font-semibold text-paper enabled:hover:bg-ink-hover [&:is(a)]:hover:bg-ink-hover disabled:bg-track disabled:text-muted',
  secondary: 'h-12 border-[1.5px] border-ink bg-paper px-5 font-semibold text-ink enabled:hover:bg-track [&:is(a)]:hover:bg-track disabled:border-stone disabled:text-muted',
  quiet: 'min-h-11 font-semibold text-ink underline hover:decoration-2',
} as const;

export type ButtonLook = keyof typeof looks;

/** Square, 48px high. One primary button per screen. */
export const buttonClass = (look: ButtonLook = 'secondary') => `inline-flex shrink-0 items-center justify-center gap-2 press leading-tight ${looks[look]}`;

export function Button({ look = 'secondary', className = '', type = 'button', ...props }: ComponentProps<'button'> & { look?: ButtonLook }) {
  return <button type={type} className={`${buttonClass(look)} ${className}`} {...props} />;
}
