import { useTranslation } from 'react-i18next';
import { languages, setLanguage, useLanguage, type Language } from '@/i18n';
import { Choices } from '@/ui/Choice';

export function LanguagePicker() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return (
    <Choices
      name="language"
      label={t('settings.language')}
      direction="row"
      options={languages.map(({ id, name }) => ({ value: id, label: <span lang={id}>{name}</span> }))}
      value={language}
      onChange={(value) => setLanguage(value as Language)}
    />
  );
}
