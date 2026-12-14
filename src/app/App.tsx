import { useTranslation } from 'react-i18next';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes } from 'react-router';
import { settingsStore } from '@/db/local';
import { GuidePage } from '@/features/guide/GuidePage';
import { LidPage } from '@/features/lid/LidPage';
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
          <Route element={<Shell />}>
            <Route index element={<StartPage />} />
            <Route path="/practice" element={<PracticePage />} />
            <Route path="/practice/P1" element={<IntroductionPage />} />
            <Route path="/practice/:part" element={<PartPage />} />
            <Route path="/lid" element={<LidPage />} />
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
