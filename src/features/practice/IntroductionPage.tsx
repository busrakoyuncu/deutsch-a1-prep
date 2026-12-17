import { useTranslation } from 'react-i18next';
import { hueOf } from '@/ui/hue';
import { Page } from '@/ui/Page';
import { BackToStart } from './ChoosePage';
import { IntroductionForm, IntroductionSentences } from './IntroductionForm';

export function IntroductionPage() {
  const { t } = useTranslation();
  return (
    <Page title={t('parts.P1.name')} lead={t('tips.P1')} hue={hueOf('P1')} aside={<IntroductionSentences />}>
      <IntroductionForm />
      <p className="mt-8"><BackToStart /></p>
    </Page>
  );
}
