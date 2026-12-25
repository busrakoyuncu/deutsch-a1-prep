import { ArrowDownIcon, ArrowRightIcon, CheckIcon } from '@phosphor-icons/react';
import { useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useParams } from 'react-router';
import { course, courseById } from '@/content/course';
import { countedIn, type CourseItem, type CourseTopic } from '@/content/course-schema';
import { isBegun, isComplete, statesFor, statesOf, withResults, type Answer, type ExerciseState } from '@/core/states';
import { recordCourse, useCourseAttempts } from '@/db/progress';
import { Study } from '@/features/part/Study';
import { useLanguage } from '@/i18n';
import { Bar, useCountText } from '@/ui/Bar';
import { buttonClass } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ExtraKeys } from '@/ui/ExtraKeys';
import { German, Mixed } from '@/ui/German';
import { Note } from '@/ui/Note';
import { BackLink, Sheet, usePageTitle } from '@/ui/Page';
import { Build } from './Build';
import { Match } from './Match';
import { Say } from './Say';
import { Typed } from './Typed';
import type { Answered } from './types';

/** So many pairs lie on the table at once. More would be a search and not an exercise. */
const PAIRS = 6;
const inSets = <T,>(items: T[]): T[][] => {
  const sets = Math.ceil(items.length / PAIRS);
  const size = Math.ceil(items.length / sets);
  return Array.from({ length: sets }, (_, i) => items.slice(i * size, (i + 1) * size));
};

/** One kind of exercise as a field: what to do, the German letters where something is typed, and the exercises. */
function Group({ label, task, keys = false, children }: { label: string; task: string; keys?: boolean; children: ReactNode }) {
  return (
    <Card label={label} hue="topics" tint>
      <p className="text-aside">{task}</p>
      {keys && <div data-keys className="sticky top-2 z-10 mt-3 w-fit rounded-2xl bg-raised p-1"><ExtraKeys /></div>}
      <div className="mt-4 grid grid-cols-1 gap-1.5">{children}</div>
    </Card>
  );
}

function Practice({ topic, solved, seed, onAnswer }: { topic: CourseTopic; solved: ReadonlySet<string>; seed: string; onAnswer: Answered }) {
  const { t } = useTranslation();
  const show = (item: CourseItem) => (item.type === 'build'
    ? <Build key={item.id} item={item} solvedAtFirst={solved.has(item.id)} seed={seed} onAnswer={onAnswer} />
    : <Typed key={item.id} item={item} solvedAtFirst={solved.has(item.id)} onAnswer={onAnswer} />);
  const sets = useMemo(() => inSets(topic.match), [topic]);
  return (
    <>
      <Group label={t('course.match')} task={t('course.matchTask')}>
        <div className="grid gap-6">{sets.map((pairs) => <Match key={pairs[0]!.id} pairs={pairs} solvedAtFirst={solved} seed={seed} onAnswer={onAnswer} />)}</div>
      </Group>
      <Group label={t('course.fill')} task={t('course.fillTask')} keys>{topic.fill.map(show)}</Group>
      <Group label={t('course.build')} task={t('course.buildTask')}>{topic.build.map(show)}</Group>
      <Group label={t('course.hear')} task={t('course.hearTask')} keys>{topic.hear.map(show)}</Group>
      <Group label={t('course.write')} task={t('course.writeTask')} keys>{topic.write.map(show)}</Group>
      <Group label={t('course.mixed')} task={t('course.mixedTask')} keys>{topic.mixed.map(show)}</Group>
    </>
  );
}

function Topic({ topic, states: stored }: { topic: CourseTopic; states: Map<string, ExerciseState> }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const text = useCountText();
  // What was right when the page was opened is shown as solved. After "practise again" everything is open once more.
  const [run, setRun] = useState(() => ({ number: 0, solved: new Set(countedIn(topic).filter((id) => stored.get(id) === 'right')) as ReadonlySet<string> }));
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [lost, setLost] = useState(false);
  usePageTitle(pick(topic.title));

  const states = statesFor(countedIn(topic), withResults(stored, answers));
  const complete = isComplete(states);
  const next = course[course.findIndex(({ id }) => id === topic.id) + 1];
  const answer: Answered = (exerciseId, right, response) => {
    setAnswers((all) => [...all, { exerciseId, points: right ? 1 : 0, maxPoints: 1 }]);
    recordCourse(exerciseId, right, response).catch(() => setLost(true));
  };
  const again = () => {
    setRun(({ number }) => ({ number: number + 1, solved: new Set() }));
    document.getElementById('practice')?.scrollIntoView();
  };

  return (
    <div data-hue="topics">
      <Sheet className="pb-24">
        <BackLink to="/learn-a1">{t('course.title')}</BackLink>
        <h1 className="mt-6 md:mt-8">
          {pick(topic.title)}
          {complete && <span className="dot-arrive ml-3 inline-flex size-[0.8em] items-center justify-center rounded-full bg-hue align-[-0.06em] text-on-hue"><CheckIcon size="0.5em" weight="bold" aria-hidden /><span className="sr-only">{t('course.complete')}</span></span>}
        </h1>
        <p className="mt-2 text-lg font-semibold"><German>{topic.de}</German></p>
        <p className="mt-1 text-muted"><Mixed text={pick(topic.summary)} /></p>
        {isBegun(states) && !complete && <div className="mt-5"><Bar states={states} label={text(states)} className="h-2" /></div>}
        {/* The page is long, and whoever comes back has read the explanation. */}
        <p className="mt-5"><a href="#practice" className="chip">{t('course.toPractice')}<ArrowDownIcon size={16} weight="bold" aria-hidden /></a></p>
        <div className="mt-8 grid grid-cols-1 gap-4">
          <Study sheet={{ sections: topic.sections }} listen />
          <div id="practice" tabIndex={-1} key={run.number} className="grid scroll-mt-4 grid-cols-1 gap-4"><Practice topic={topic} solved={run.solved} seed={`${topic.id}${run.number}`} onAnswer={answer} /></div>
          <Card label={t('course.say')}>
            <p className="mb-4 text-aside text-muted">{t('course.sayTask')}</p>
            <Say lines={topic.say} />
          </Card>
          {lost && <Note tone="error" boxed>{t('common.saveFailed')}</Note>}
          <div aria-live="polite" className="empty:hidden">{complete && <Note tone="right" boxed>{t('course.complete')}</Note>}</div>
          <p className="mt-2 flex flex-wrap items-center gap-3">
            {next && <Link to={`/learn-a1/${next.id}`} className={`${buttonClass('primary')} h-auto! min-h-12 max-w-full shrink! py-2.5`}>{t('course.next', { topic: pick(next.title) })}<ArrowRightIcon size={18} weight="bold" className="shrink-0" aria-hidden /></Link>}
            {isBegun(states) && <button type="button" onClick={again} className="chip">{t('course.practiseAgain')}</button>}
          </p>
        </div>
      </Sheet>
    </div>
  );
}

export function TopicPage() {
  const { topic: id = '' } = useParams();
  const attempts = useCourseAttempts();
  const states = useMemo(() => attempts && statesOf(attempts), [attempts]);
  const topic = courseById(id);
  if (!topic) return <Navigate to="/learn-a1" replace />;
  if (!states) return null;
  return <Topic key={topic.id} topic={topic} states={states} />;
}
