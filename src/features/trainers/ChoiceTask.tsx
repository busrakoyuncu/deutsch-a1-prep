import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Exercise, Translated } from '@/content/schema';
import { useLanguage } from '@/i18n';
import { Button } from '@/ui/Button';
import { Choices, type ChoiceOption } from '@/ui/Choice';
import { useKeys } from '@/ui/useKeys';
import { Explanation, Frame, useExam } from './Frame';
import type { TrainerProps } from './types';

/** One question, one right option. Used for recordings, websites, signs and grammar choices. */
export function ChoiceTask({ trainer, question, stimulus, options, solution, explanation, direction, errorTag, after, extra, blocked = false }: {
  trainer: TrainerProps<Exercise>;
  question: ReactNode;
  stimulus?: ReactNode;
  options: ChoiceOption[];
  solution: string;
  explanation: Translated;
  direction?: 'column' | 'row' | 'ads' | 'pictures';
  errorTag?: string;
  after?: ReactNode;
  /** Stands next to the main button once the answer has been checked. */
  extra?: ReactNode;
  /** True while something has to happen before the answer can be checked, such as listening. */
  blocked?: boolean;
}) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const { draft, exercise, next, onDraft, onResult } = trainer;
  const [value, setValue] = useState(typeof draft === 'string' ? draft : undefined);
  const [checked, setChecked] = useState(false);
  const exam = useExam();
  const right = value === solution;

  const choose = (choice: string) => {
    setValue(choice);
    onDraft(choice);
  };
  const check = () => {
    if (value === undefined || checked || blocked) return;
    setChecked(true);
    onResult({ points: right ? 1 : 0, maxPoints: 1, responses: value, errorTags: right || !errorTag ? [] : [errorTag] });
  };
  // In an exam nothing is checked here: the answer is kept, and marked when the section is handed in.
  const act = checked || exam ? next.go : check;
  useKeys({
    Enter: act,
    ...(checked ? {} : Object.fromEntries(options.map((option, i) => [String(i + 1), () => choose(option.value)]))),
  });

  return (
    <Frame
      verdict={checked ? { tone: right ? 'right' : 'wrong', text: t(right ? 'common.right' : 'common.wrong') } : undefined}
      extra={checked && extra}
      action={<Button look="primary" onClick={act} disabled={!checked && !exam && (value === undefined || blocked)}>{checked || exam ? next.label : t('common.check')}</Button>}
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
