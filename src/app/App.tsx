import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Link, Navigate, Route, Routes, useParams } from 'react-router';
import { buttonClass } from '@/ui/Button';
import { Page } from '@/ui/Page';
import { ErrorBoundary } from './ErrorBoundary';
import { firstPages } from './first-page';
import { Shell } from './Shell';

/**
 * Every page is loaded when it is opened. The exam exercises, the civics questions and the A1 topics are large, and
 * nobody should wait for the two that are not on the screen.
 */
const load = {
  start: () => import('@/features/start/StartPage'),
  part: () => import('@/features/part/PartPage'),
  group: () => import('@/features/part/GroupPage'),
  round: () => import('@/features/round/RoundPage'),
  mock: () => import('@/features/mock/MockPage'),
  mockRun: () => import('@/features/mock/MockRunPage'),
  guide: () => import('@/features/guide/GuidePage'),
  settings: () => import('@/features/settings/SettingsPage'),
  lid: () => import('@/features/lid'),
  course: () => import('@/features/course'),
};
type Load = typeof load;
type Name = keyof Load;

const arrived: Partial<Record<Name, unknown>> = {};
const fetchPage = async <N extends Name>(name: N): Promise<Awaited<ReturnType<Load[N]>>> => {
  const page = (await load[name]()) as Awaited<ReturnType<Load[N]>>;
  arrived[name] = page;
  return page;
};

/**
 * A page that is shown as soon as it is there. One that has arrived already is handed over on the spot: a promise,
 * even a kept one, makes React show nothing first and then wait 300 ms before it shows the page.
 */
function page<N extends Name>(name: N, pick: (module: Awaited<ReturnType<Load[N]>>) => ComponentType) {
  return lazy(() => {
    const here = arrived[name] as Awaited<ReturnType<Load[N]>> | undefined;
    if (!here) return fetchPage(name).then((module) => ({ default: pick(module) }));
    const now = { then: (done: (module: { default: ComponentType }) => void) => done({ default: pick(here) }) };
    return now as unknown as Promise<{ default: ComponentType }>;
  });
}

/** Fetches the page of this address before the app is drawn. A failure is reported by the page itself when it is drawn. */
export async function fetchFirstPage(pathname: string): Promise<void> {
  const name = firstPages[pathname.split('/')[1] ?? ''];
  if (name) await fetchPage(name).catch(() => undefined);
}

const StartPage = page('start', (module) => module.StartPage);
const PartPage = page('part', (module) => module.PartPage);
const GroupPage = page('group', (module) => module.GroupPage);
const RoundPage = page('round', (module) => module.RoundPage);
const MockPage = page('mock', (module) => module.MockPage);
const MockRunPage = page('mockRun', (module) => module.MockRunPage);
const GuidePage = page('guide', (module) => module.GuidePage);
const SettingsPage = page('settings', (module) => module.SettingsPage);
const LidPage = page('lid', (module) => module.LidPage);
const LidPractice = page('lid', (module) => module.LidPractice);
const LidTest = page('lid', (module) => module.LidTest);
const CoursePage = page('course', (module) => module.CoursePage);
const TopicPage = page('course', (module) => module.TopicPage);
const ReviewPage = page('course', (module) => module.ReviewPage);
const WordsPage = page('course', (module) => module.WordsPage);

/** How long after the start the other pages are fetched, in milliseconds, so that the next click does not wait. */
const FETCH_REST = 2500;

function NotFound() {
  const { t } = useTranslation();
  return (
    <Page title={t('notFound.title')} back={false}>
      <Link to="/" className={buttonClass('primary')}>{t('common.overview')}</Link>
    </Page>
  );
}

/** The address of a part in earlier versions of the app: `/practice/S1` leads to `/part/S1` now. */
function OldPart() {
  const { part } = useParams();
  return <Navigate to={`/part/${part}`} replace />;
}

/** `/topics/hello` leads to `/learn-a1/hello` now. */
function OldTopic() {
  const { topic } = useParams();
  return <Navigate to={topic ? `/learn-a1/${topic}` : '/learn-a1'} replace />;
}

export function App() {
  useEffect(() => {
    // One that fails is asked for again when it is opened.
    const timer = setTimeout(() => (Object.keys(load) as Name[]).forEach((name) => void fetchPage(name).catch(() => undefined)), FETCH_REST);
    return () => clearTimeout(timer);
  }, []);
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/round" element={<RoundPage />} />
            {/* The address of a round in earlier versions. */}
            <Route path="/session" element={<Navigate to="/round" replace />} />
            <Route path="/mock/:id/run" element={<MockRunPage />} />
            <Route path="/lid/practice" element={<LidPractice />} />
            <Route path="/lid/test" element={<LidTest />} />
            <Route element={<Shell />}>
              {/* The app opens on Learn A1. */}
              <Route index element={<CoursePage />} />
              <Route path="/exam" element={<StartPage />} />
              <Route path="/lid" element={<LidPage />} />
              <Route path="/learn-a1" element={<CoursePage />} />
              <Route path="/learn-a1/review" element={<ReviewPage />} />
              <Route path="/learn-a1/words" element={<WordsPage />} />
              <Route path="/learn-a1/:topic" element={<TopicPage />} />
              {/* The address of Learn A1 in earlier versions. */}
              <Route path="/topics/:topic?" element={<OldTopic />} />
              <Route path="/part/:part" element={<PartPage />} />
              <Route path="/part/:part/:group" element={<GroupPage />} />
              <Route path="/practice/:part" element={<OldPart />} />
              <Route path="/mock/:id" element={<MockPage />} />
              <Route path="/guide" element={<GuidePage />} />
              <Route path="/settings" element={<SettingsPage />} />
              {/* Screens from earlier versions. Everything on them is on the page of the exam now. */}
              {['/practice', '/progress', '/welcome'].map((path) => <Route key={path} path={path} element={<Navigate to="/exam" replace />} />)}
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
