import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { updateSettings } from '@/db/local';
import { IntroductionForm } from '@/features/practice/IntroductionForm';
import { LanguagePicker } from '@/features/settings/LanguagePicker';
import { Button } from '@/ui/Button';
import { usePageTitle } from '@/ui/Page';

export function WelcomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState<'language' | 'introduction'>('language');
  usePageTitle(t(step === 'language' ? 'welcome.title' : 'welcome.introTitle'));

  const finish = () => {
    updateSettings({ welcomed: true });
    void navigate('/', { replace: true });
  };

  if (step === 'language') {
    return (
      <main className="mx-auto max-w-[36rem] px-4 pt-16 pb-16 sm:px-8 sm:pt-28">
        <h1>{t('welcome.title')}</h1>
        <p className="mt-3 text-lg text-muted">{t('welcome.text')}</p>
        <div className="mt-10"><LanguagePicker /></div>
        <Button look="primary" className="mt-10 px-7! text-lg" onClick={() => { setStep('introduction'); window.scrollTo(0, 0); }}>{t('welcome.continue')}</Button>
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-[56rem] px-4 pt-10 pb-16 sm:px-8 sm:pt-16">
      <h1>{t('welcome.introTitle')}</h1>
      <p className="mt-3 mb-10 max-w-[60ch] text-lg text-muted">{t('welcome.introText')}</p>
      <IntroductionForm />
      <div className="mt-10 flex flex-wrap gap-3 border-t border-line pt-6">
        <Button look="primary" className="px-7! text-lg" onClick={finish}>{t('welcome.continue')}</Button>
        <Button look="quiet" onClick={finish}>{t('common.skip')}</Button>
      </div>
    </main>
  );
}
