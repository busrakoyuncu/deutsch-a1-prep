import { useTranslation } from 'react-i18next';
import { Facts } from '@/ui/Facts';
import { Page } from '@/ui/Page';

const officialPage = 'https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Integrationskurse/Abschlusspruefung/abschlusspruefung-node.html';

export function LidPage() {
  const { t } = useTranslation();
  return (
    <Page title={t('lid.title')} lead={t('lid.text')}>
      <h2 className="mb-2">{t('lid.facts')}</h2>
      <Facts
        rows={[
          { label: t('lid.questions'), value: t('lid.questionsValue') },
          { label: t('lid.answers'), value: t('lid.answersValue') },
          { label: t('lid.time'), value: t('lid.timeValue') },
          { label: t('lid.pass'), value: t('lid.passValue') },
          { label: t('lid.fee'), value: t('lid.feeValue') },
        ]}
      />
      <p className="mt-6"><a href={officialPage} target="_blank" rel="noreferrer" className="text-focus underline">{t('lid.link')}</a></p>
    </Page>
  );
}
