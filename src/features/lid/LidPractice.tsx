import { ArrowRightIcon } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';
import { civicsById, civicsQuestions } from '@/content/civics';
import type { CivicsQuestion } from '@/content/schema';
import { isComplete, statesFor, statesOf, withoutRound, withResults } from '@/core/states';
import { recordCivics, useCivicsAttempts } from '@/db/progress';
import { RoundFrame } from '@/features/round/RoundFrame';
import { Explanation, Frame } from '@/features/trainers/Frame';
import { useLanguage } from '@/i18n';
import { Bar, Legend, useCountText } from '@/ui/Bar';
import { Button } from '@/ui/Button';
import { Note } from '@/ui/Note';
import { usePageTitle } from '@/ui/Page';
import { hereLink } from '@/ui/HereCard';
import { RoundEnd } from '@/ui/RoundEnd';
import { useKeys } from '@/ui/useKeys';
import { Mistakes } from './Mistakes';
import { Question, TranslationToggle } from './Question';
import { civicsKey, practiceStore, translationStore, useStartCivics, type PracticeRound } from './store';

/** `here`: this question is the round's next one. In a second tab that fell behind it is not, and then the round is left as it is. */
function Step({ question, round, here, last, onNext }: { question: CivicsQuestion; round: PracticeRound; here: boolean; last: boolean; onNext: () => void }) {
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
    if (here) practiceStore.set({ ...round, draft: choice });
  };
  const check = () => {
    if (value === undefined || checked) return;
    setChecked(true);
    if (here) practiceStore.set({ ...round, draft: undefined, answers: [...round.answers, value] });
    recordCivics([{ questionId: question.id, right, response: value, durationMs: Date.now() - startedAt.current }], 'practice').catch(() => setSaveFailed(true));
  };
  const act = checked ? onNext : check;
  useKeys({ Enter: act });

  return (
    <Frame
      verdict={checked ? { tone: right ? 'right' : 'wrong', text: t(right ? 'common.right' : 'common.wrong') } : undefined}
      action={<Button look="primary" onClick={act} disabled={value === undefined}>{t(!checked ? 'common.check' : last ? 'common.finish' : 'common.next')}</Button>}
    >
      {saveFailed && <div className="mb-4"><Note tone="error" boxed>{t('common.saveFailed')}</Note></div>}
      <div className="mb-5 flex items-center justify-between gap-3">
        <p className="text-sm text-muted">{t(`lid.topics.${question.topic}`)}</p>
        <TranslationToggle />
      </div>
      <Question question={question} seed={round.id} value={value} onChange={choose} checked={checked} translate={translate} />
      {checked && <Explanation><p>{pick(question.explanation)}</p></Explanation>}
    </Frame>
  );
}

function Summary({ round }: { round: PracticeRound }) {
  const { t } = useTranslation();
  const text = useCountText();
  const attempts = useCivicsAttempts();
  const { practise } = useStartCivics(attempts);
  const key = civicsKey(round);
  const answered = round.items.flatMap((id, i) => {
    const question = civicsById(id);
    return question ? [{ question, answer: round.answers[i] }] : [];
  });
  const mistakes = answered.filter(({ question, answer }) => answer !== question.correct);
  const again = () => practise(key === 'mistakes' ? 'all' : key);

  // The bar: the topic of the round. A mixed round has none and shows its own questions.
  const topic = civicsQuestions.filter((question) => question.topic === key).map((question) => question.id);
  const shown = topic.length > 0 ? topic : [...new Set(round.items)];
  const results = answered.map(({ question, answer }) => ({ exerciseId: question.id, points: answer === question.correct ? 1 : 0, maxPoints: 1 }));
  const after = withResults(statesOf(attempts ?? []), results);
  const before = statesOf(withoutRound(attempts ?? [], results.map((result) => result.exerciseId)));
  const states = statesFor(shown, after);
  const complete = topic.length > 0 && isComplete(statesFor(topic, after));
  const sentence = [mistakes.length === 0 && t('summary.allRight'), complete && t('summary.complete')].filter(Boolean).join(' ');
  const arrow = <ArrowRightIcon size={18} weight="bold" aria-hidden />;
  const name = key === 'all' ? t('lid.mixed') : key === 'mistakes' ? t('lid.mistakesRound') : t(`lid.topics.${key}` as 'lid.topics.staat');

  return (
    <RoundEnd
      page={t('summary.title')}
      where={name}
      title={t('common.partly', { points: answered.length - mistakes.length, max: answered.length })}
      result={sentence || undefined}
      hue="civics"
      complete={complete}
      main={mistakes.length > 0
        ? <Button look="primary" onClick={() => practise(key, { items: mistakes.map(({ question }) => question.id) })}>{t('summary.retry')}{arrow}</Button>
        : <Button look="primary" onClick={again}>{t('summary.again')}{arrow}</Button>}
      more={(
        <>
          {mistakes.length > 0 && <button type="button" onClick={again} className={hereLink}>{t('summary.again')}</button>}
          <Link to="/lid" className={hereLink}>{t('common.overview')}</Link>
        </>
      )}
      below={<Mistakes items={mistakes} />}
    >
      <div className="mt-7">
        <Bar states={states} before={statesFor(shown, before)} label={text(states)} className="h-3" />
        <div className="mt-3"><Legend states={states} lead={t(topic.length > 0 ? 'summary.soFar.topic' : 'summary.soFar.questions')} /></div>
      </div>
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
    <RoundFrame title={<span lang="de">{t('lid.title')}</span>} hue="civics" closeTo="/lid" index={index} total={total}>
      <Step key={index} question={question} round={round} here={round.answers.length === index} last={index + 1 === total} onNext={() => setIndex(Math.max(index + 1, round.answers.length))} />
    </RoundFrame>
  );
}

export function LidPractice() {
  const round = practiceStore.use();
  return round ? <Round key={round.id} round={round} /> : <Navigate to="/lid" replace />;
}
