import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router';
import { GuidePage } from '@/features/guide/GuidePage';
import { ChoosePage } from '@/features/practice/ChoosePage';
import { IntroductionPage } from '@/features/practice/IntroductionPage';
import { SessionPage } from '@/features/session/SessionPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { StartPage } from '@/features/start/StartPage';
import { buttonClass } from '@/ui/Button';
import { Page } from '@/ui/Page';
import { Shell } from './Shell';

/** The civics questions are large, so this part is only loaded when someone opens it. */
const LidPage = lazy(() => import('@/features/lid').then((lid) => ({ default: lid.LidPage })));
const LidPractice = lazy(() => import('@/features/lid').then((lid) => ({ default: lid.LidPractice })));
const LidTest = lazy(() => import('@/features/lid').then((lid) => ({ default: lid.LidTest })));

function NotFound() {
  const { t } = useTranslation();
  return (
    <Page title={t('notFound.title')}>
      <Link to="/" className={buttonClass('primary')}>{t('notFound.home')}</Link>
    </Page>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/session" element={<SessionPage />} />
        <Route path="/lid/practice" element={<Suspense fallback={null}><LidPractice /></Suspense>} />
        <Route path="/lid/test" element={<Suspense fallback={null}><LidTest /></Suspense>} />
        <Route element={<Shell />}>
          <Route index element={<StartPage />} />
          <Route path="/lid" element={<Suspense fallback={null}><LidPage /></Suspense>} />
          <Route path="/practice/P1" element={<IntroductionPage />} />
          <Route path="/practice/:part" element={<ChoosePage />} />
          <Route path="/guide" element={<GuidePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          {/* Screens from before the map. Everything on them is on the start screen now. */}
          {['/practice', '/progress', '/welcome'].map((path) => <Route key={path} path={path} element={<Navigate to="/" replace />} />)}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
