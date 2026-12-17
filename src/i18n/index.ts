import i18next from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import type { Translated } from '@/content/schema';
import en from './en.json';

/**
 * The app is in English. To add a language: put its file next to `en.json`, add it to `resources` below and to `translated`
 * in the content schema, translate the content, and let people choose it in the settings.
 */
export type Language = keyof Translated;

void i18next.use(initReactI18next).init({
  resources: { en: { translation: en } },
  lng: 'en',
  interpolation: { escapeValue: false },
});

export function useLanguage() {
  const { i18n } = useTranslation();
  const language = i18n.language as Language;
  return {
    language,
    /** Picks the learner's language from translated content. */
    pick: (text: Translated) => text[language],
    number: (value: number) => new Intl.NumberFormat(language).format(value),
  };
}
