import type { ComponentProps } from 'react';

const looks = {
  primary: 'bg-accent text-on-accent font-semibold enabled:hover:bg-accent-hover disabled:bg-line disabled:text-muted',
  secondary: 'border border-edge bg-surface text-ink font-medium enabled:hover:border-ink disabled:text-muted',
  quiet: 'text-ink font-medium underline decoration-edge hover:decoration-ink',
} as const;

export type ButtonLook = keyof typeof looks;

export const buttonClass = (look: ButtonLook = 'secondary') =>
  `inline-flex min-h-11 items-center justify-center gap-2 press rounded-lg px-4 py-2 ${looks[look]}`;

export function Button({ look = 'secondary', className = '', type = 'button', ...props }: ComponentProps<'button'> & { look?: ButtonLook }) {
  return <button type={type} className={`${buttonClass(look)} ${className}`} {...props} />;
}
