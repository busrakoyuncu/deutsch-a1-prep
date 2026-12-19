import { useTranslation } from 'react-i18next';
import type { AdChoice, DrillChoice, SignTrueFalse } from '@/content/schema';
import { drillTag } from '@/core/drill';
import { useLanguage } from '@/i18n';
import type { ChoiceOption } from '@/ui/Choice';
import { German } from '@/ui/German';
import { Listen } from '@/ui/Listen';
import { ChoiceTask } from './ChoiceTask';
import type { TrainerProps } from './types';

export function AdTrainer(props: TrainerProps<AdChoice>) {
  const { t } = useTranslation();
  const { exercise } = props;
  return (
    <ChoiceTask
      trainer={props}
      stimulus={<p lang="de" className="text-lg">{exercise.situation}</p>}
      question={t('reading.instruction2')}
      direction="ads"
      options={exercise.ads.map((ad, i) => ({
        value: String(i),
        label: (
          <span lang="de" className="block">
            <span className="block text-sm break-all text-muted">{i === 0 ? 'a' : 'b'} · {ad.site}</span>
            <span className="mt-2 block text-lg leading-snug font-semibold">{ad.heading}</span>
            {ad.lines.map((line) => <span key={line} className="mt-1 block">{line}</span>)}
          </span>
        ),
      }))}
      solution={String(exercise.correct)}
      explanation={exercise.explanation}
    />
  );
}

/** The words on the answer sheet, with a translation. */
export function useTrueFalse(): ChoiceOption[] {
  const { t } = useTranslation();
  return [
    { value: 'true', label: <><German>richtig</German><span className="text-muted"> · {t('reading.true')}</span></> },
    { value: 'false', label: <><German>falsch</German><span className="text-muted"> · {t('reading.false')}</span></> },
  ];
}

export function SignTrainer(props: TrainerProps<SignTrueFalse>) {
  const { t } = useTranslation();
  const { exercise } = props;
  return (
    <ChoiceTask
      trainer={props}
      stimulus={
        <>
          <p lang="de" className="text-muted">{exercise.place}</p>
          <div lang="de" className="mt-3 grid gap-1 rounded-row border-2 border-ink bg-raised px-6 py-7 text-center text-lg">
            {exercise.sign.map((line, i) => <p key={line} className={i === 0 ? 'text-xl font-semibold' : ''}>{line}</p>)}
          </div>
          <p lang="de" className="mt-6 text-lg">{exercise.statement}</p>
        </>
      }
      question={t('reading.instruction3')}
      direction="row"
      options={useTrueFalse()}
      solution={String(exercise.correct)}
      explanation={exercise.explanation}
    />
  );
}

export function DrillChoiceTrainer(props: TrainerProps<DrillChoice>) {
  const { pick } = useLanguage();
  const { exercise } = props;
  const [question = '', ...gap] = pick(exercise.prompt).split('\n');
  const right = exercise.options[exercise.correct] ?? '';
  return (
    <ChoiceTask
      trainer={props}
      stimulus={gap.length > 0 ? <p lang="de" className="text-xl font-semibold whitespace-pre-line">{gap.join('\n')}</p> : undefined}
      question={question}
      options={exercise.options.map((option, i) => ({ value: String(i), label: <German>{option}</German> }))}
      solution={String(exercise.correct)}
      explanation={exercise.explanation}
      errorTag={drillTag(exercise)}
      after={gap.length === 0 && <div className="mt-2 flex items-center gap-1"><German className="font-semibold">{right}</German><Listen text={right} /></div>}
    />
  );
}
