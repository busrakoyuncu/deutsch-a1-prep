import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { civicsById } from '@/content/civics';
import type { CivicsQuestion } from '@/content/schema';
import { recordCivics, useCivicsAttempts } from '@/db/progress';
import { SessionFrame } from '@/features/session/SessionFrame';
import { Explanation, Frame } from '@/features/trainers/Frame';
import { useLanguage } from '@/i18n';
import { Button } from '@/ui/Button';
import { Note } from '@/ui/Note';
import { usePageTitle } from '@/ui/Page';
import { BackLink, RoundEnd } from '@/ui/RoundEnd';
import { useKeys } from '@/ui/useKeys';
import { Mistakes } from './Mistakes';
import { Question, TranslationToggle } from './Question';
import { civicsKey, practiceStore, translationStore, useStartCivics, type PracticeRound } from './store';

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
    practiceStore.set({ ...round, draft: undefined, answers: [...round.answers, value] });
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
  const attempts = useCivicsAttempts();
  const { practise } = useStartCivics(attempts);
  const key = civicsKey(round);
  const answered = round.items.flatMap((id, i) => {
    const question = civicsById(id);
    return question ? [{ question, answer: round.answers[i] }] : [];
  });
  const mistakes = answered.filter(({ question, answer }) => answer !== question.correct);

  return (
    <RoundEnd
      page={t('summary.title')}
      title={t('summary.title')}
      result={mistakes.length === 0 ? t('summary.allRight') : t('common.partly', { points: answered.length - mistakes.length, max: answered.length })}
      hue="civics"
    >
      <div className="flex flex-wrap items-center gap-3">
        {mistakes.length > 0 && <Button look="primary" onClick={() => practise(key, { items: mistakes.map(({ question }) => question.id) })}>{t('summary.retry')}</Button>}
        <Button look={mistakes.length > 0 ? 'secondary' : 'primary'} onClick={() => practise(key === 'mistakes' ? 'all' : key)}>{t('summary.again')}</Button>
        <BackLink to="/lid">{t('lid.backToPage')}</BackLink>
      </div>
      <Mistakes items={mistakes} />
    </RoundEnd>
  );
}

function Round({ round }: { round: PracticeRound }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(round.answers.length);
  const total = round.items.length;
  const question = civicsById(round.items[index] ?? '');
  usePageTitle(t('lid.title'));

  if (index >= total) return <Summary round={round} />;
  // The questions changed since this round was started.
  if (!question) return <Navigate to="/lid" replace />;
  return (
    <SessionFrame title={t('lid.title')} hue="civics" closeTo="/lid" index={index} total={total} longTitle>
      <Step key={index} question={question} round={round} last={index + 1 === total} onNext={() => setIndex(index + 1)} />
    </SessionFrame>
  );
}

export function LidPractice() {
  const round = practiceStore.use();
  return round ? <Round key={round.id} round={round} /> : <Navigate to="/lid" replace />;
}
