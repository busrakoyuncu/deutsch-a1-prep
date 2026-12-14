import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TextTrueFalse } from '@/content/schema';
import { useLanguage } from '@/i18n';
import { Button } from '@/ui/Button';
import { Choices } from '@/ui/Choice';
import { German, Highlighted } from '@/ui/German';
import { Note } from '@/ui/Note';
import { useKeys } from '@/ui/useKeys';
import { Frame } from './Frame';
import type { TrainerProps } from './types';

export function TextTrainer({ exercise, draft, onDraft, onResult, next }: TrainerProps<TextTrueFalse>) {
  const { t } = useTranslation();
  const { pick, number } = useLanguage();
  const { statements } = exercise;
  const [answers, setAnswers] = useState<(string | null)[]>(() =>
    Array.isArray(draft) && draft.length === statements.length ? (draft as (string | null)[]) : statements.map(() => null),
  );
  const [checked, setChecked] = useState(false);
  const isRight = (i: number) => answers[i] === String(statements[i]?.correct);
  const points = statements.filter((_, i) => isRight(i)).length;
  const complete = answers.every((answer) => answer !== null);

  const answer = (index: number, value: string) => {
    if (index < 0) return;
    const changed = answers.map((old, i) => (i === index ? value : old));
    setAnswers(changed);
    onDraft(changed);
  };
  const check = () => {
    if (!complete || checked) return;
    setChecked(true);
    onResult({ points, maxPoints: statements.length, responses: answers });
  };
  const act = checked ? next.go : check;
  const firstOpen = answers.indexOf(null);
  useKeys({ Enter: act, ...(checked ? {} : { 1: () => answer(firstOpen, 'true'), 2: () => answer(firstOpen, 'false') }) });

  return (
    <Frame
      wide
      verdict={checked ? { tone: points === statements.length ? 'right' : 'wrong', text: points === statements.length ? t('common.right') : t('common.partly', { points: number(points), max: statements.length }) } : undefined}
      action={<Button look="primary" onClick={act} disabled={!complete}>{checked ? next.label : t('common.check')}</Button>}
    >
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
        <p lang="de" className="paper rounded-lg p-5 leading-relaxed whitespace-pre-line lg:sticky lg:top-24">
          <Highlighted text={exercise.text} passages={checked ? statements.map((s) => s.evidence) : []} />
        </p>
        <div>
          <h2 className="mb-5">{t('reading.instruction1')}</h2>
          <ol className="grid gap-7">
            {statements.map((statement, i) => (
              <li key={statement.text}>
                <p lang="de" className="mb-2.5 text-lg">{statement.text}</p>
                <Choices
                  name={`${exercise.id}-${i}`}
                  label={statement.text}
                  direction="row"
                  options={[{ value: 'true', label: <German>richtig</German> }, { value: 'false', label: <German>falsch</German> }]}
                  value={answers[i] ?? undefined}
                  onChange={(value) => answer(i, value)}
                  solution={checked ? String(statement.correct) : undefined}
                  numbered={i === firstOpen}
                />
                {checked && <div className="reveal mt-3"><Note tone={isRight(i) ? 'right' : 'wrong'}>{pick(statement.explanation)}</Note></div>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Frame>
  );
}
