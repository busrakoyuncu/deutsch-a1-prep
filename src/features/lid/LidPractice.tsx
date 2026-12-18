import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';
import { civicsById, civicsQuestions } from '@/content/civics';
import type { CivicsQuestion } from '@/content/schema';
import { isComplete, tilesOf, tileStates, withoutRound, withResults } from '@/core/tiles';
import { recordCivics, useCivicsAttempts } from '@/db/progress';
import { SessionFrame } from '@/features/session/SessionFrame';
import { Explanation, Frame } from '@/features/trainers/Frame';
import { useLanguage } from '@/i18n';
import { Button } from '@/ui/Button';
import { Note } from '@/ui/Note';
import { usePageTitle } from '@/ui/Page';
import { hereLink } from '@/ui/HereCard';
import { RoundEnd } from '@/ui/RoundEnd';
import { Legend, TileWall, useTileText } from '@/ui/Tiles';
import { useKeys } from '@/ui/useKeys';
import { Mistakes } from './Mistakes';
import { Question, TranslationToggle } from './Question';
import { civicsKey, marksOf, practiceStore, translationStore, useStartCivics, type PracticeRound } from './store';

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

/** A wall shows a whole topic up to this size. A bigger one shows the questions of the round. */
const MOST_ON_WALL = 60;

function Summary({ round }: { round: PracticeRound }) {
  const { t } = useTranslation();
  const text = useTileText();
  const attempts = useCivicsAttempts();
  const { practise } = useStartCivics(attempts);
  const key = civicsKey(round);
  const answered = round.items.flatMap((id, i) => {
    const question = civicsById(id);
    return question ? [{ question, answer: round.answers[i] }] : [];
  });
  const mistakes = answered.filter(({ question, answer }) => answer !== question.correct);
  const again = () => practise(key === 'mistakes' ? 'all' : key);

  // The wall: the whole topic if it is small enough, or else the questions of this round.
  const topic = civicsQuestions.filter((question) => question.topic === key).map((question) => question.id);
  const wall = topic.length > 0 && topic.length <= MOST_ON_WALL ? topic : [...new Set(round.items)];
  const results = answered.map(({ question, answer }) => ({ exerciseId: question.id, points: answer === question.correct ? 1 : 0, maxPoints: 1 }));
  const after = withResults(tileStates(attempts ?? []), results);
  const before = tileStates(withoutRound(attempts ?? [], results.map((result) => result.exerciseId)));
  const tiles = tilesOf(wall, after);
  const complete = topic.length > 0 && isComplete(tilesOf(topic, after));
  const name = key === 'all' ? t('lid.mixed') : key === 'mistakes' ? t('lid.mistakesRound') : t(`lid.topics.${key}` as 'lid.topics.staat');

  return (
    <RoundEnd
      page={t('summary.title')}
      station={name}
      title={t(complete ? 'summary.complete' : 'summary.title')}
      result={mistakes.length === 0 ? t('summary.allRight') : t('common.partly', { points: answered.length - mistakes.length, max: answered.length })}
      hue="civics"
      complete={complete}
    >
      <div className="mt-8">
        <TileWall tiles={tiles} before={tilesOf(wall, before)} label={text(tiles)} />
        <div className="mt-3"><Legend tiles={tiles} /></div>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
        {mistakes.length > 0 ? (
          <>
            <Button look="primary" onClick={() => practise(key, { items: mistakes.map(({ question }) => question.id) })}>{t('summary.retry')}</Button>
            <button type="button" onClick={again} className={hereLink}>{t('summary.again')}</button>
          </>
        ) : <Button look="primary" onClick={again}>{t('summary.again')}</Button>}
        <Link to="/lid" className={hereLink}>{t('lid.backToPage')}</Link>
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
    <SessionFrame title={<span lang="de">{t('lid.title')}</span>} hue="civics" closeTo="/lid" index={index} total={total} marks={marksOf(round)} longTitle>
      <Step key={index} question={question} round={round} last={index + 1 === total} onNext={() => setIndex(index + 1)} />
    </SessionFrame>
  );
}

export function LidPractice() {
  const round = practiceStore.use();
  return round ? <Round key={round.id} round={round} /> : <Navigate to="/lid" replace />;
}
