import { ArrowRightIcon, BookmarkSimpleIcon, CaretRightIcon, CheckIcon, ShuffleIcon } from '@phosphor-icons/react';
import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { course, courseById } from '@/content/course';
import { countedIn, courseLevels, type CourseTopic } from '@/content/course-schema';
import { countStates, isBegun, isComplete, statesFor, statesOf, whereLeftOff, type ExerciseState } from '@/core/states';
import { useCourseAttempts } from '@/db/progress';
import { useLanguage } from '@/i18n';
import { Bar, useCountText } from '@/ui/Bar';
import { buttonClass } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ContinueCard, MoreLinks } from '@/ui/ContinueCard';
import { German } from '@/ui/German';
import { Sheet, usePageTitle } from '@/ui/Page';
import { ProgressRow } from '@/ui/ProgressRow';
import { useRail } from '@/ui/useRail';
import { topicOf } from './exercises';
import { Results } from './Search';

export function CoursePage() {
  const { t } = useTranslation();
  const { number, pick } = useLanguage();
  const attempts = useCourseAttempts();
  const text = useCountText();
  const rail = useRail();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  // The field answers every key at once. The results follow a moment later.
  const searched = useDeferredValue(query.trim());
  usePageTitle(t('course.title'));
  if (!attempts) return null;

  const states = statesOf(attempts);
  const statesIn = (topic: CourseTopic): ExerciseState[] => statesFor(countedIn(topic), states);
  const all = course.flatMap(statesIn);
  const done = course.filter((topic) => isComplete(statesIn(topic)));
  const { place, first, before } = whereLeftOff({
    places: course.map(({ id }) => id),
    visits: attempts.flatMap(({ exerciseId, at }) => { const topic = topicOf.get(exerciseId); return topic ? [{ place: topic, at }] : []; }),
    open: [],
    complete: (id) => { const topic = courseById(id); return topic !== undefined && isComplete(statesIn(topic)); },
  });
  const current = place === undefined ? undefined : courseById(place);

  return (
    <div data-hue="topics">
      <Sheet width="home" className="pb-24">
        <h1 className="sr-only">{t('course.title')}</h1>
        <div className="grid gap-4 wide:gap-5 two:grid-cols-[26rem_minmax(0,1fr)] two:items-start">
          <div ref={rail} className="rail grid gap-4 wide:grid-cols-12 wide:gap-5 two:grid-cols-1">
            {current && (
              <ContinueCard
                className="wide:col-span-7 two:col-span-1"
                label={t(first ? 'home.startHere' : 'home.leftOff')}
                title={pick(current.title)}
                tag={<German>{current.de}</German>}
                states={statesIn(current)}
                hue="topics"
                action={(
                  <Link to={`/learn-a1/${current.id}`} className={buttonClass('primary')}>
                    {t(first ? 'common.start' : 'common.continue')}<ArrowRightIcon size={18} weight="bold" aria-hidden />
                  </Link>
                )}
              >
                {before.length > 0 && (
                  <MoreLinks label={t('home.before')}>
                    {before.map((id) => <Link key={id} to={`/learn-a1/${id}`} className="chip">{pick(courseById(id)!.title)}</Link>)}
                  </MoreLinks>
                )}
              </ContinueCard>
            )}
            <section aria-label={t('home.overall')} className="card flex flex-col wide:col-span-5 two:col-span-1">
              <p className="flex flex-wrap items-end gap-x-3 gap-y-1">
                <span className="font-display text-[clamp(5rem,21vw,7.5rem)] leading-[0.78] font-bold tracking-[-0.055em] tabular-nums">{number(countStates(all).right)}</span>
                {' '}
                <span className="pb-1 text-lg leading-tight font-semibold">{t('home.right')}</span>
              </p>
              {isBegun(all) && <div className="mt-5"><Bar states={all} label={text(all)} className="h-3" /></div>}
              <p className="mt-auto pt-6 text-aside text-muted">{t('course.text')}</p>
              {done.length > 0 && <p className="mt-3 flex items-center gap-2 text-aside"><CheckIcon size={16} weight="bold" className="text-hue" aria-hidden />{t('course.done', { count: done.length })}</p>}
            </section>
            <nav aria-label={t('course.more')} className="card grid gap-1.5 wide:col-span-12 two:col-span-1">
              {[...(attempts.length > 0 ? [{ to: '/learn-a1/review', name: t('review.title'), what: t('review.what'), Icon: ShuffleIcon }] : []), { to: '/learn-a1/words', name: t('words.title'), what: t('words.what'), Icon: BookmarkSimpleIcon }].map(({ to, name, what, Icon }) => (
                <Link key={to} to={to} className="row no-underline">
                  <Icon size={22} className="shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1"><span className="block leading-snug font-semibold">{name}</span><span className="block text-sm text-muted">{what}</span></span>
                  <CaretRightIcon size={16} weight="bold" className="shrink-0 text-muted" aria-hidden />
                </Link>
              ))}
            </nav>
          </div>

          <div className="grid gap-4 wide:gap-5">
          <search className="grid gap-1.5">
            <label htmlFor="search" className="label">{t('search.label')}</label>
            <input id="search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('search.example')} autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" className="field w-full text-lg" />
          </search>
          {/* The search is noted in the address when a result is opened, so the way back leads to it again. */}
          {searched ? <div onClickCapture={(event) => (event.target as Element).closest('a') && setParams({ q: searched }, { replace: true })}><Results query={searched} /></div> : (
          <div className="grid gap-4 wide:grid-cols-2 wide:items-start wide:gap-5">
            {courseLevels.map((level) => (
              <Card key={level} label={level} aside={t(`course.level.${level === 'A1.1' ? 'one' : 'two'}`)} hue="topics" tint>
                <ol className="grid gap-1.5">
                  {course.filter((topic) => topic.level === level).map((topic) => (
                    <li key={topic.id}>
                      <ProgressRow to={`/learn-a1/${topic.id}`} name={pick(topic.title)} aside={<German>{topic.de}</German>} states={statesIn(topic)} current={topic.id === current?.id} barClass="w-8 min-[22.5rem]:w-12" />
                    </li>
                  ))}
                </ol>
              </Card>
            ))}
          </div>
          )}
          </div>
        </div>
      </Sheet>
    </div>
  );
}
