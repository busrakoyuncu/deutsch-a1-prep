import { useTranslation } from 'react-i18next';
import type { CivicsQuestion } from '@/content/schema';
import { useLanguage } from '@/i18n';
import { Mark } from '@/ui/Choice';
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
      <div className="flex flex-wrap items-center justify-between gap-3 border-t-[1.5px] border-ink pt-3">
        <h2>{t('summary.mistakes')}</h2>
        <TranslationToggle />
      </div>
      <ul className="divide-y divide-track">
        {items.map(({ question, answer }) => {
          const translation = translate ? question.translation[language] : undefined;
          const option = (index: number) => (
            <span className="min-w-0 flex-1">
              <span lang="de" className="block">{question.options[index]}</span>
              {translation?.options && <span className="block text-sm text-muted">{translation.options[index]}</span>}
            </span>
          );
          return (
            <li key={question.id} className="py-5">
              <h3 lang="de">{question.question}</h3>
              {translation && <p className="text-muted">{translation.question}</p>}
              {question.picture && <div className="mt-3"><Picture question={question} small /></div>}
              <p className="mt-2.5 flex items-start gap-2">
                <Mark right={false} />
                <span className="sr-only">{t('common.yourAnswer')}:</span>
                {answer === undefined ? <span className="text-muted">{t('lid.noAnswer')}</span> : option(answer)}
              </p>
              <p className="mt-1 flex items-start gap-2 font-semibold">
                <Mark right />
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
