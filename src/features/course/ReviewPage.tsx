import { ArrowRightIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { courseById } from '@/content/course';
import type { CoursePair } from '@/content/course-schema';
import { pickReview } from '@/core/review';
import type { CourseAttempt } from '@/core/types';
import { recordCourse, useCourseAttempts } from '@/db/progress';
import { useLanguage } from '@/i18n';
import { Button, buttonClass } from '@/ui/Button';
import { Note } from '@/ui/Note';
import { BackLink, Sheet, usePageTitle } from '@/ui/Page';
import { Build } from './Build';
import { Group, itemById, pairById, topicOf } from './exercises';
import { Match } from './Match';
import { Typed } from './Typed';
import type { Answered } from './types';
import { WithWords } from './WordCard';

const PAIRS = 5;
const ITEMS = 8;
const NONE: ReadonlySet<string> = new Set();

/** What comes back this time. Two pairs with the same meaning or the same word could not be told apart, so only one of them comes. */
function chosenFrom(attempts: CourseAttempt[]) {
  const pairs: CoursePair[] = [];
  for (const id of pickReview(attempts.filter(({ exerciseId }) => pairById.has(exerciseId)), (one) => topicOf.get(one), 60)) {
    const pair = pairById.get(id)!;
    if (pairs.length < PAIRS && !pairs.some((other) => other.de === pair.de || other.meaning.en === pair.meaning.en)) pairs.push(pair);
  }
  // One pair alone would be no question, so others of the same topics lie beside it.
  if (pairs.length > 0 && pairs.length < 4) {
    for (const pair of pairs.flatMap(({ id }) => courseById(topicOf.get(id)!)!.match)) {
      if (pairs.length < 4 && !pairs.some((other) => other.de === pair.de || other.meaning.en === pair.meaning.en)) pairs.push(pair);
    }
  }
  const items = pickReview(attempts.filter(({ exerciseId }) => itemById.has(exerciseId)), (one) => topicOf.get(one), ITEMS).map((id) => itemById.get(id)!);
  return { pairs, items };
}

function Review({ attempts, seed, again }: { attempts: CourseAttempt[]; seed: string; again: () => void }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  // Settled when the review starts, so that an answer does not change what is on the screen.
  const [{ pairs, items }] = useState(() => chosenFrom(attempts));
  const [right, setRight] = useState<ReadonlySet<string>>(NONE);
  const [lost, setLost] = useState(false);
  const answer: Answered = (id, isRight, response) => {
    if (isRight) setRight((all) => new Set([...all, id]));
    recordCourse(id, isRight, response).catch(() => setLost(true));
  };
  const total = pairs.length + items.length;
  const topics = [...new Set([...pairs, ...items].map(({ id }) => topicOf.get(id)!))];

  if (total === 0) return (
    <div className="card">
      <p>{t('review.empty')}</p>
      <p className="mt-5"><Link to="/learn-a1" className={buttonClass('primary')}>{t('course.title')}<ArrowRightIcon size={18} weight="bold" aria-hidden /></Link></p>
    </div>
  );
  return (
    <>
      {pairs.length > 0 && <Group label={t('course.match')} task={t('course.matchTask')}><Match pairs={pairs} solvedAtFirst={NONE} seed={seed} onAnswer={answer} /></Group>}
      {items.length > 0 && (
        <Group label={t('course.mixed')} task={t('review.task')} keys>
          {items.map((item) => (item.type === 'build'
            ? <Build key={item.id} item={item} solvedAtFirst={false} seed={seed} onAnswer={answer} />
            : <Typed key={item.id} item={item} solvedAtFirst={false} onAnswer={answer} />))}
        </Group>
      )}
      {lost && <Note tone="error" boxed>{t('common.saveFailed')}</Note>}
      <div aria-live="polite" className="empty:hidden">
        {right.size >= total && <Note tone="right" boxed>{t('review.done')}</Note>}
      </div>
      <p><Button look={right.size >= total ? 'primary' : undefined} onClick={again}>{t('review.again')}</Button></p>
      <section aria-labelledby="review-topics" className="card">
        <h2 id="review-topics" className="label mb-3">{t('review.from')}</h2>
        <p className="flex flex-wrap gap-2">{topics.map((id) => <Link key={id} to={`/learn-a1/${id}`} className="chip">{pick(courseById(id)!.title)}</Link>)}</p>
      </section>
    </>
  );
}

/** Exercises from every topic that was practised, the wrong ones first. */
export function ReviewPage() {
  const { t } = useTranslation();
  const attempts = useCourseAttempts();
  const [run, setRun] = useState(0);
  usePageTitle(t('review.title'));
  if (!attempts) return null;
  const again = () => {
    setRun(run + 1);
    window.scrollTo(0, 0);
  };
  return (
    <WithWords>
      <div data-hue="topics">
        <Sheet className="pb-28">
          <BackLink to="/learn-a1">{t('course.title')}</BackLink>
          <h1 className="mt-6 md:mt-8">{t('review.title')}</h1>
          <p className="mt-2 text-muted">{t('review.text')}</p>
          <div className="mt-8 grid grid-cols-1 gap-4"><Review key={run} attempts={attempts} seed={`review${attempts.length}-${run}`} again={again} /></div>
        </Sheet>
      </div>
    </WithWords>
  );
}
