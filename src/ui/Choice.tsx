import { CheckCircleIcon, XCircleIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

export interface ChoiceOption {
  value: string;
  label: ReactNode;
}

/**
 * Native radio buttons, so arrow keys and screen readers work as usual.
 * `solution` is set once the answer has been checked.
 */
export function Choices({ name, label, options, value, onChange, solution, direction = 'column', numbered = false }: {
  name: string;
  label: ReactNode;
  options: ChoiceOption[];
  value: string | undefined;
  onChange: (value: string) => void;
  solution?: string;
  direction?: 'column' | 'row' | 'ads' | 'pictures';
  numbered?: boolean;
}) {
  const { t } = useTranslation();
  const checked = solution !== undefined;
  const pictures = direction === 'pictures';
  const corner = pictures ? 'absolute top-2 left-2' : '';
  const layout = { column: 'grid gap-2', row: 'flex flex-wrap gap-2', ads: 'grid gap-4 sm:grid-cols-2', pictures: 'grid grid-cols-3 gap-2 sm:gap-4' }[direction];
  return (
    <fieldset className={layout} disabled={checked}>
      <legend className="sr-only">{label}</legend>
      {options.map((option, index) => {
        const isRight = checked && option.value === solution;
        const isWrong = checked && option.value === value && option.value !== solution;
        const look = isRight
          ? 'border-good bg-good-soft'
          : isWrong
            ? 'border-bad bg-bad-soft'
            : checked
              ? 'border-line bg-surface'
              : 'border-edge bg-surface hover:border-ink has-checked:border-ink has-checked:bg-accent-soft has-checked:ring-1 has-checked:ring-ink';
        return (
          <label
            key={option.value}
            className={`flex min-h-11 press rounded-lg border has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus ${pictures ? 'relative flex-col items-stretch px-2 pt-8 pb-4' : `gap-3 px-4 py-2.5 ${direction === 'ads' ? 'items-start' : 'items-center'}`} ${look}`}
          >
            <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} className="sr-only" />
            {numbered && !checked && (
              <kbd aria-hidden className={`hidden size-6 shrink-0 items-center justify-center rounded border border-line font-sans text-sm text-muted pointer-fine:inline-flex ${corner}`}>
                {index + 1}
              </kbd>
            )}
            {isRight && <CheckCircleIcon size={22} weight="fill" className={`mt-px shrink-0 text-good ${corner}`} aria-hidden />}
            {isWrong && <XCircleIcon size={22} weight="fill" className={`mt-px shrink-0 text-bad ${corner}`} aria-hidden />}
            <span className="min-w-0 flex-1">
              {(isRight || isWrong) && <span className="sr-only">{t(isRight ? 'common.rightAnswer' : 'common.yourAnswer')}: </span>}
              {option.label}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
