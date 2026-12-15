import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes } from 'react-router';
import { settingsStore } from '@/db/local';
import { GuidePage } from '@/features/guide/GuidePage';
import { IntroductionPage } from '@/features/practice/IntroductionPage';
import { PartPage } from '@/features/practice/PartPage';
import { PracticePage } from '@/features/practice/PracticePage';
import { ProgressPage } from '@/features/progress/ProgressPage';
import { SessionPage } from '@/features/session/SessionPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { StartPage } from '@/features/start/StartPage';
import { WelcomePage } from '@/features/welcome/WelcomePage';
import { buttonClass } from '@/ui/Button';
import { Page } from '@/ui/Page';
import { Shell } from './Shell';

/** The civics questions are large, so this part is only loaded when someone opens it. */
const LidPage = lazy(() => import('@/features/lid').then((lid) => ({ default: lid.LidPage })));
const LidPractice = lazy(() => import('@/features/lid').then((lid) => ({ default: lid.LidPractice })));
const LidTest = lazy(() => import('@/features/lid').then((lid) => ({ default: lid.LidTest })));

const Welcomed = () => (settingsStore.use().welcomed ? <Outlet /> : <Navigate to="/welcome" replace />);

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
        <Route path="/welcome" element={<WelcomePage />} />
        <Route element={<Welcomed />}>
          <Route path="/session" element={<SessionPage />} />
          <Route path="/lid/practice" element={<Suspense fallback={null}><LidPractice /></Suspense>} />
          <Route path="/lid/test" element={<Suspense fallback={null}><LidTest /></Suspense>} />
          <Route element={<Shell />}>
            <Route index element={<StartPage />} />
            <Route path="/practice" element={<PracticePage />} />
            <Route path="/practice/P1" element={<IntroductionPage />} />
            <Route path="/practice/:part" element={<PartPage />} />
            <Route path="/lid" element={<Suspense fallback={null}><LidPage /></Suspense>} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/guide" element={<GuidePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
