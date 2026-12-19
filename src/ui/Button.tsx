import type { ComponentProps, KeyboardEvent } from 'react';

const looks = {
  primary: 'h-12 rounded-full bg-ink px-6 font-semibold text-paper enabled:hover:bg-ink-hover [&:is(a)]:hover:bg-ink-hover disabled:bg-track disabled:text-muted',
  secondary: 'h-12 rounded-full bg-wash px-6 font-semibold text-ink enabled:hover:bg-wash-hover [&:is(a)]:hover:bg-wash-hover disabled:text-muted',
  quiet: 'chip',
} as const;

export type ButtonLook = keyof typeof looks;

/** A pill, 48px high. One primary button per screen. */
export const buttonClass = (look: ButtonLook = 'secondary') => `inline-flex shrink-0 items-center justify-center gap-2 press leading-tight no-underline ${looks[look]}`;

/** A held key presses a button once. So a long Enter on "Check" never also presses "Next". */
const once = (event: KeyboardEvent<HTMLButtonElement>) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
};

export function Button({ look = 'secondary', className = '', type = 'button', onKeyDown, ...props }: ComponentProps<'button'> & { look?: ButtonLook }) {
  const keyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    once(event);
    onKeyDown?.(event);
  };
  return <button type={type} className={`${buttonClass(look)} ${className}`} onKeyDown={keyDown} {...props} />;
}
