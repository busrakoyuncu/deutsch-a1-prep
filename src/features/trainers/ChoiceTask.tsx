import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Exercise, Translated } from '@/content/schema';
import { useLanguage } from '@/i18n';
import { Button } from '@/ui/Button';
import { Choices, type ChoiceOption } from '@/ui/Choice';
import { useKeys } from '@/ui/useKeys';
import { Explanation, Frame } from './Frame';
import type { TrainerProps } from './types';

/** One question, one right option. Used for websites, signs and grammar choices. */
export function ChoiceTask({ trainer, question, stimulus, options, solution, explanation, direction, errorTag, after }: {
  trainer: TrainerProps<Exercise>;
  question: string;
  stimulus?: ReactNode;
  options: ChoiceOption[];
  solution: string;
  explanation: Translated;
  direction?: 'column' | 'row' | 'ads';
  errorTag?: string;
  after?: ReactNode;
}) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const { draft, exercise, next, onDraft, onResult } = trainer;
  const [value, setValue] = useState(typeof draft === 'string' ? draft : undefined);
  const [checked, setChecked] = useState(false);
  const right = value === solution;

  const choose = (choice: string) => {
    setValue(choice);
    onDraft(choice);
  };
  const check = () => {
    if (value === undefined || checked) return;
    setChecked(true);
    onResult({ points: right ? 1 : 0, maxPoints: 1, responses: value, errorTags: right || !errorTag ? [] : [errorTag] });
  };
  const act = checked ? next.go : check;
  useKeys({
    Enter: act,
    ...(checked ? {} : Object.fromEntries(options.map((option, i) => [String(i + 1), () => choose(option.value)]))),
  });

  return (
    <Frame
      verdict={checked ? { tone: right ? 'right' : 'wrong', text: t(right ? 'common.right' : 'common.wrong') } : undefined}
      action={<Button look="primary" onClick={act} disabled={value === undefined}>{checked ? next.label : t('common.check')}</Button>}
    >
      {stimulus}
      <h2 className={stimulus ? 'mt-8 mb-3' : 'mb-4'}>{question}</h2>
      <Choices name={exercise.id} label={question} options={options} value={value} onChange={choose} solution={checked ? solution : undefined} direction={direction} numbered />
      {checked && (
        <Explanation>
          <p>{pick(explanation)}</p>
          {after}
        </Explanation>
      )}
    </Frame>
  );
}
