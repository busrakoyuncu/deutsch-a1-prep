import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Link, Navigate, Route, Routes, useParams } from 'react-router';
import { GuidePage } from '@/features/guide/GuidePage';
import { MockPage } from '@/features/mock/MockPage';
import { MockRunPage } from '@/features/mock/MockRunPage';
import { GroupPage } from '@/features/part/GroupPage';
import { PartPage } from '@/features/part/PartPage';
import { RoundPage } from '@/features/round/RoundPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { StartPage } from '@/features/start/StartPage';
import { buttonClass } from '@/ui/Button';
import { Page } from '@/ui/Page';
import { ErrorBoundary } from './ErrorBoundary';
import { Shell } from './Shell';

/** The civics questions are large, so this part is only loaded when someone opens it. */
const LidPage = lazy(() => import('@/features/lid').then((lid) => ({ default: lid.LidPage })));
const LidPractice = lazy(() => import('@/features/lid').then((lid) => ({ default: lid.LidPractice })));
const LidTest = lazy(() => import('@/features/lid').then((lid) => ({ default: lid.LidTest })));
/** So are the A1 topics, with all their texts. */
const CoursePage = lazy(() => import('@/features/course').then((topics) => ({ default: topics.CoursePage })));
const TopicPage = lazy(() => import('@/features/course').then((topics) => ({ default: topics.TopicPage })));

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

export function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Routes>
          <Route path="/round" element={<RoundPage />} />
          {/* The address of a round in earlier versions. */}
          <Route path="/session" element={<Navigate to="/round" replace />} />
          <Route path="/mock/:id/run" element={<MockRunPage />} />
          <Route path="/lid/practice" element={<Suspense fallback={null}><LidPractice /></Suspense>} />
          <Route path="/lid/test" element={<Suspense fallback={null}><LidTest /></Suspense>} />
          <Route element={<Shell />}>
            <Route index element={<StartPage />} />
            <Route path="/lid" element={<Suspense fallback={null}><LidPage /></Suspense>} />
            <Route path="/topics" element={<Suspense fallback={null}><CoursePage /></Suspense>} />
            <Route path="/topics/:topic" element={<Suspense fallback={null}><TopicPage /></Suspense>} />
            <Route path="/part/:part" element={<PartPage />} />
            <Route path="/part/:part/:group" element={<GroupPage />} />
            <Route path="/practice/:part" element={<OldPart />} />
            <Route path="/mock/:id" element={<MockPage />} />
            <Route path="/guide" element={<GuidePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            {/* Screens from earlier versions. Everything on them is on the home page now. */}
            {['/practice', '/progress', '/welcome'].map((path) => <Route key={path} path={path} element={<Navigate to="/" replace />} />)}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
