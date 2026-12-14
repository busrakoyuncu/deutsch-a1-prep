import i18next from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import type { Translated } from '@/content/schema';
import en from './en.json';
import tr from './tr.json';

export type Language = keyof Translated;

/** To add a language: add its file here, add it to `translated` in the content schema, and translate the content. */
export const languages: { id: Language; name: string }[] = [
  { id: 'tr', name: 'Türkçe' },
  { id: 'en', name: 'English' },
];

const stored = localStorage.getItem('a1.language');
const isLanguage = (value: string | null): value is Language => languages.some((language) => language.id === value);
const initial: Language = isLanguage(stored) ? stored : navigator.language.startsWith('tr') ? 'tr' : 'en';

const applyToDocument = (language: string) => {
  document.documentElement.lang = language;
  document.documentElement.dir = i18next.dir(language);
};
i18next.on('languageChanged', applyToDocument);

void i18next.use(initReactI18next).init({
  resources: { tr: { translation: tr }, en: { translation: en } },
  lng: initial,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export function setLanguage(language: Language): void {
  localStorage.setItem('a1.language', language);
  void i18next.changeLanguage(language);
}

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
