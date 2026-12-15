import { CheckCircleIcon, XCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { CivicsQuestion } from '@/content/schema';
import { useLanguage } from '@/i18n';
import { Picture, TranslationToggle } from './Question';
import { translationStore } from './store';

/** Wrong answers at the end of a round or a test, each with the right one and the reason. */
export function Mistakes({ items }: { items: { question: CivicsQuestion; answer: number | undefined }[] }) {
  const { t } = useTranslation();
  const { language, pick } = useLanguage();
  const translate = translationStore.use();
  if (items.length === 0) return null;

  return (
    <section className="mt-12">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h2>{t('summary.mistakes')}</h2>
        <TranslationToggle />
      </div>
      <ul className="divide-y divide-line border-y border-line">
        {items.map(({ question, answer }) => {
          const translation = translate ? question.translation[language] : undefined;
          const option = (index: number) => (
            <span className="min-w-0 flex-1">
              <span lang="de" className="block">{question.options[index]}</span>
              {translation?.options && <span className="block text-[0.95rem] text-muted">{translation.options[index]}</span>}
            </span>
          );
          return (
            <li key={question.id} className="py-5">
              <h3 lang="de">{question.question}</h3>
              {translation && <p className="text-muted">{translation.question}</p>}
              {question.picture && <div className="mt-3"><Picture question={question} small /></div>}
              <p className="mt-2.5 flex items-start gap-2">
                <XCircleIcon size={22} weight="fill" className="mt-0.5 shrink-0 text-bad" aria-hidden />
                <span className="sr-only">{t('common.yourAnswer')}:</span>
                {answer === undefined ? <span className="text-muted">{t('lid.noAnswer')}</span> : option(answer)}
              </p>
              <p className="mt-1 flex items-start gap-2 font-semibold">
                <CheckCircleIcon size={22} weight="fill" className="mt-0.5 shrink-0 text-good" aria-hidden />
                <span className="sr-only">{t('common.rightAnswer')}:</span>
                {option(question.correct)}
              </p>
              <p className="mt-2 text-muted">{pick(question.explanation)}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
