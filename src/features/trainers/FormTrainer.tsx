import { useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { FormExercise, FormField } from '@/content/schema';
import { checkForm, openFields, type FieldResult } from '@/core/form';
import { useLanguage } from '@/i18n';
import { Button } from '@/ui/Button';
import { ExtraKeys } from '@/ui/ExtraKeys';
import { de, German, Highlighted, Mixed } from '@/ui/German';
import { Note } from '@/ui/Note';
import { useKeys } from '@/ui/useKeys';
import { formDraft } from './drafts';
import { Explanation, Frame, useExam } from './Frame';
import type { TrainerProps } from './types';

function FieldFeedback({ form, field, result }: { form: FormExercise; field: FormField; result: FieldResult }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  // The answer and the name of a field are German inside an English sentence.
  const answer = de(field.accepted?.[0] ?? '');
  const owner = form.fields.find((other) => other.id === result.belongsTo);
  const text = result.correct
    ? result.spelling ? t('form.spelling', { answer }) : t('common.right')
    : {
        'form.empty': t('form.empty', { answer }),
        'form.wrong-field': t('form.wrongField', { answer, label: de(owner?.label ?? '') }),
        'form.number': t('form.number', { answer }),
        'form.date-order': t('form.dateOrder', { answer }),
        'form.wrong-info': t('form.wrongInfo', { answer }),
      }[result.tag ?? 'form.wrong-info'];
  return (
    <div id={`${field.id}-feedback`} className="reveal mt-1.5 text-sm">
      <Note tone={result.correct ? 'right' : 'wrong'}>
        <Mixed text={text} />
        {!result.correct && <span className="block text-muted"><German>{field.label}</German> = {pick(field.meaning)}</span>}
      </Note>
    </div>
  );
}

export function FormTrainer({ exercise, draft, onDraft, onResult, next }: TrainerProps<FormExercise>) {
  const { t } = useTranslation();
  const { pick, number } = useLanguage();
  const form = useRef<HTMLFormElement>(null);
  const [answers, setAnswers] = useState(() => formDraft(draft));
  const [results, setResults] = useState<FieldResult[]>();
  const exam = useExam();
  const open = openFields(exercise);
  const points = results?.filter((result) => result.correct).length ?? 0;

  const change = (id: string, value: string) => {
    const changed = { ...answers, [id]: value };
    setAnswers(changed);
    onDraft(changed);
  };
  const check = () => {
    if (results) return;
    const marked = checkForm(exercise, answers);
    setResults(marked);
    onResult({
      points: marked.filter((result) => result.correct).length,
      maxPoints: marked.length,
      responses: answers,
      errorTags: [...new Set(marked.flatMap((result) => result.tag ?? []))],
    });
  };
  const act = results || exam ? next.go : check;
  const filled = open.every((field) => answers[field.id]?.trim());
  useKeys({ Enter: () => (results || exam ? next.go() : filled && check()) });

  /** Enter moves on to the next empty field, like Tab. After the last one it hands in the form, but never a half-filled one. */
  const onEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const inputs = [...(form.current?.querySelectorAll<HTMLInputElement>('input[type=text]:enabled') ?? [])];
    const following = inputs.slice(inputs.indexOf(event.currentTarget) + 1).find((input) => input.value === '');
    if (following) return following.focus();
    // Out of the field first, so that the next Enter goes on to the next exercise.
    event.currentTarget.blur();
    if (filled && !exam) check();
  };

  return (
    <Frame
      wide
      verdict={results ? { tone: points === results.length ? 'right' : 'wrong', text: points === results.length ? t('common.right') : t('common.partly', { points: number(points), max: results.length }) } : undefined}
      extra={!results && <ExtraKeys />}
      action={<Button look="primary" onClick={act} disabled={!results && !exam && open.every((field) => !answers[field.id]?.trim())}>{results || exam ? next.label : t('common.check')}</Button>}
    >
      <p className="mb-5 text-muted">{t('form.instruction')}</p>
      <div className="grid items-start gap-8 desk:grid-cols-2 desk:gap-12">
        <div className="desk:sticky desk:top-20">
          <p lang="de" className="text-lg leading-relaxed">
            <Highlighted text={exercise.situation} passages={results ? open.flatMap((field) => field.evidence ?? []) : []} />
          </p>
          {results && <Explanation><p>{pick(exercise.explanation)}</p></Explanation>}
        </div>

        <form ref={form} autoComplete="off" onSubmit={(event) => event.preventDefault()} className="paper overflow-hidden">
          <h2 lang="de" className="border-b border-line px-4 py-4">{exercise.formTitle}</h2>
          <div className="divide-y divide-line">
            {exercise.fields.map((field) => {
              const result = results?.find((item) => item.fieldId === field.id);
              const id = `${exercise.id}-${field.id}`;
              // Right is green, not right is ink. Red is kept for things that fail.
              const line = result ? (result.correct ? 'border-2 border-good' : 'border-2 border-ink') : '';
              if (!field.accepted) {
                return (
                  <div key={field.id} lang="de" className="grid gap-x-4 px-4 py-2.5 md:grid-cols-[11rem_1fr]">
                    <span className="text-muted">{field.label}</span>
                    <span>{field.given}</span>
                  </div>
                );
              }
              return (
                <div key={field.id} className="grid gap-x-4 gap-y-1 px-4 py-2.5 md:grid-cols-[11rem_1fr] md:items-baseline">
                  {field.kind === 'choice' ? (
                    <>
                      <span id={id} lang="de" className="font-semibold">{field.label}</span>
                      <div>
                        <div role="radiogroup" aria-labelledby={id} aria-describedby={result && `${field.id}-feedback`} className="flex flex-wrap gap-x-5">
                          {field.options?.map((option) => (
                            <label key={option} lang="de" className="flex min-h-11 items-center gap-2">
                              <input type="radio" name={id} checked={answers[field.id] === option} disabled={Boolean(results)} onChange={() => change(field.id, option)} className="size-5" />
                              {option}
                            </label>
                          ))}
                        </div>
                        {result && <FieldFeedback form={exercise} field={field} result={result} />}
                      </div>
                    </>
                  ) : (
                    <>
                      <label htmlFor={id} lang="de" className="font-semibold">{field.label}</label>
                      <div>
                        <input
                          id={id}
                          type="text"
                          lang="de"
                          value={answers[field.id] ?? ''}
                          onChange={(event) => change(field.id, event.target.value)}
                          onKeyDown={onEnter}
                          disabled={Boolean(results)}
                          aria-describedby={result && `${field.id}-feedback`}
                          enterKeyHint="next"
                          autoCapitalize="off"
                          autoCorrect="off"
                          spellCheck={false}
                          className={`field w-full ${line}`}
                        />
                        {result && <FieldFeedback form={exercise} field={field} result={result} />}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </form>
      </div>
    </Frame>
  );
}
