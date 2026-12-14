import { useTranslation } from 'react-i18next';
import { IntroductionForm } from './IntroductionForm';
import { BackToPractice, PartHeader } from './PartPage';

export function IntroductionPage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-[56rem]">
      <BackToPractice />
      <PartHeader part="P1" />
      <p className="mt-2 mb-10 max-w-[60ch]">{t('tips.P1')}</p>
      <IntroductionForm />
    </div>
  );
}
