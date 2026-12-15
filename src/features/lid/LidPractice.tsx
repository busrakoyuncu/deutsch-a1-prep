import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';
import { civicsById, civicsQuestions } from '@/content/civics';
import type { CivicsQuestion } from '@/content/schema';
import { pickQuestions } from '@/core/civics';
import { newId } from '@/db/id';
import { recordCivics, useCivicsAttempts } from '@/db/progress';
import { SessionFrame } from '@/features/session/SessionFrame';
import { Explanation, Frame } from '@/features/trainers/Frame';
import { useLanguage } from '@/i18n';
import { Button, buttonClass } from '@/ui/Button';
import { Note } from '@/ui/Note';
import { usePageTitle } from '@/ui/Page';
import { useKeys } from '@/ui/useKeys';
import { Mistakes } from './Mistakes';
import { Question, TranslationToggle } from './Question';
import { practiceStore, ROUND, translationStore, useStartCivics, type PracticeRound } from './store';

function Step({ question, round, last, onNext }: { question: CivicsQuestion; round: PracticeRound; last: boolean; onNext: () => void }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const translate = translationStore.use();
  const [value, setValue] = useState(round.draft);
  const [checked, setChecked] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const startedAt = useRef(0);
  const right = value === question.correct;

  useEffect(() => {
    startedAt.current = Date.now();
    window.scrollTo(0, 0);
  }, []);

  const choose = (choice: number) => {
    setValue(choice);
    practiceStore.set({ ...round, draft: choice });
  };
  const check = () => {
    if (value === undefined || checked) return;
    setChecked(true);
    practiceStore.set({ id: round.id, items: round.items, answers: [...round.answers, value] });
    recordCivics([{ questionId: question.id, right, response: value, durationMs: Date.now() - startedAt.current }], 'practice').catch(() => setSaveFailed(true));
  };
  const act = checked ? onNext : check;
  useKeys({ Enter: act });

  return (
    <Frame
      verdict={checked ? { tone: right ? 'right' : 'wrong', text: t(right ? 'common.right' : 'common.wrong') } : undefined}
      action={<Button look="primary" onClick={act} disabled={value === undefined}>{t(!checked ? 'common.check' : last ? 'common.finish' : 'common.next')}</Button>}
    >
      {saveFailed && <div className="mb-4"><Note tone="wrong" boxed>{t('common.saveFailed')}</Note></div>}
      <div className="mb-5 flex items-center justify-between gap-3">
        <p className="text-muted">{t(`lid.topics.${question.topic}`)}</p>
        <TranslationToggle />
      </div>
      <Question question={question} seed={round.id} value={value} onChange={choose} checked={checked} translate={translate} />
      {checked && <Explanation><p>{pick(question.explanation)}</p></Explanation>}
    </Frame>
  );
}

function Summary({ round }: { round: PracticeRound }) {
  const { t } = useTranslation();
  const { practise } = useStartCivics();
  const attempts = useCivicsAttempts();
  const answered = round.items.flatMap((id, i) => {
    const question = civicsById(id);
    return question ? [{ question, answer: round.answers[i] }] : [];
  });
  const mistakes = answered.filter(({ question, answer }) => answer !== question.correct);
  const more = () => {
    const id = newId();
    practise(pickQuestions(civicsQuestions, attempts ?? [], ROUND, id), id);
  };

  return (
    <main className="mx-auto max-w-[44rem] px-4 pt-10 pb-16 sm:px-8 sm:pt-16">
      <h1>{t('summary.title')}</h1>
      <p className="mt-2 text-xl tabular-nums">
        {mistakes.length === 0 ? t('summary.allRight') : t('common.partly', { points: answered.length - mistakes.length, max: answered.length })}
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        {mistakes.length > 0 && <Button look="primary" onClick={() => practise(mistakes.map(({ question }) => question.id))}>{t('summary.retry')}</Button>}
        <Button look={mistakes.length > 0 ? 'secondary' : 'primary'} onClick={more}>{t('lid.more')}</Button>
        <Link to="/lid" className={buttonClass('quiet')}>{t('lid.backToPage')}</Link>
      </div>
      <Mistakes items={mistakes} />
    </main>
  );
}

function Round({ round }: { round: PracticeRound }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(round.answers.length);
  const total = round.items.length;
  const question = civicsById(round.items[index] ?? '');
  usePageTitle(index >= total ? t('summary.title') : t('lid.title'));

  if (index >= total) return <Summary round={round} />;
  // The questions changed since this round was started.
  if (!question) return <Navigate to="/lid" replace />;
  return (
    <SessionFrame title={t('lid.title')} closeTo="/lid" index={index} total={total} longTitle>
      <Step key={index} question={question} round={round} last={index + 1 === total} onNext={() => setIndex(index + 1)} />
    </SessionFrame>
  );
}

export function LidPractice() {
  const round = practiceStore.use();
  return round ? <Round key={round.id} round={round} /> : <Navigate to="/lid" replace />;
}
