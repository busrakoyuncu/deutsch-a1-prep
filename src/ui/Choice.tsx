import { CheckIcon, XIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

export interface ChoiceOption {
  value: string;
  label: ReactNode;
}

const mark = 'flex size-6 shrink-0 items-center justify-center rounded-full';

/** The mark that says right or not right, next to an answer. */
export const AnswerMark = ({ right, className = '' }: { right: boolean; className?: string }) => (
  <span aria-hidden className={`${mark} text-paper ${right ? 'bg-good' : 'bg-ink'} ${className}`}>{right ? <CheckIcon size={16} weight="bold" /> : <XIcon size={16} weight="bold" />}</span>
);

/**
 * Native radio buttons, so arrow keys and screen readers work as usual.
 * `solution` is set once the answer has been checked: the right option turns soft green with a check,
 * a wrong choice keeps its ink edge and gets a cross. Nothing turns red.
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
  const layout = { column: 'grid gap-2', row: 'grid grid-cols-2 gap-2', ads: 'grid gap-4 md:grid-cols-2', pictures: 'grid grid-cols-3 gap-2 md:gap-4' }[direction];
  const shape = pictures ? 'relative flex-col items-stretch pt-9 pb-4' : `gap-3 ${direction === 'ads' ? 'items-start' : 'items-center'} min-h-14`;
  return (
    <fieldset className={layout} disabled={checked}>
      <legend className="sr-only">{label}</legend>
      {options.map((option, index) => {
        const isRight = checked && option.value === solution;
        const isWrong = checked && option.value === value && option.value !== solution;
        return (
          <label key={option.value} className={`group flex option ${shape} ${isRight ? 'border-good bg-good-soft' : checked && !isWrong ? 'text-muted' : ''}`}>
            <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} className="sr-only" />
            {numbered && !checked && <kbd aria-hidden className={`key group-has-checked:border-ink group-has-checked:bg-ink group-has-checked:text-paper ${corner}`}>{index + 1}</kbd>}
            {(isRight || isWrong) && <AnswerMark right={isRight} className={corner} />}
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
