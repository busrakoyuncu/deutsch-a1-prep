import { TranslateIcon } from '@phosphor-icons/react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { pictureUrl } from '@/content/civics';
import type { CivicsQuestion } from '@/content/schema';
import { optionOrder } from '@/core/civics';
import { useLanguage } from '@/i18n';
import { Choices } from '@/ui/Choice';
import { German } from '@/ui/German';
import { useKeys } from '@/ui/useKeys';
import { translationStore } from './store';

export function TranslationToggle() {
  const { t } = useTranslation();
  const on = translationStore.use();
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => translationStore.set(!on)}
      className="inline-flex min-h-11 shrink-0 items-center gap-2 press rounded-lg border border-edge bg-surface px-3 hover:border-ink aria-pressed:border-ink aria-pressed:bg-accent-soft aria-pressed:ring-1 aria-pressed:ring-ink"
    >
      <TranslateIcon size={20} aria-hidden />{t('lid.translation')}
    </button>
  );
}

export function Picture({ question, small = false }: { question: CivicsQuestion; small?: boolean }) {
  const { pick } = useLanguage();
  const { picture } = question;
  if (!picture) return null;
  return (
    <figure>
      <img
        src={pictureUrl(picture.file)}
        width={picture.width}
        height={picture.height}
        alt={pick(picture.alt)}
        className={`h-auto w-auto max-w-full rounded-md ${small ? 'max-h-40' : 'max-h-[24rem]'}`}
      />
      {picture.credit && <figcaption lang="de" className="mt-1.5 text-sm text-muted">{picture.credit}</figcaption>}
    </figure>
  );
}

/** One official question with its four options. `value` and `solution` are option numbers in the official order. */
export function Question({ question, seed, value, onChange, checked = false, translate }: {
  question: CivicsQuestion;
  seed: string;
  value: number | undefined;
  onChange: (value: number) => void;
  checked?: boolean;
  translate: boolean;
}) {
  const { language } = useLanguage();
  const order = optionOrder(question, seed);
  const translation = translate ? question.translation[language] : undefined;
  const heading = useRef<HTMLHeadingElement>(null);
  const options = useRef<HTMLDivElement>(null);

  // A new question takes the focus. Screen readers read it out, and Enter no longer repeats the last button.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  const choose = (option: number) => {
    onChange(option);
    options.current?.querySelector<HTMLInputElement>(`input[value="${option}"]`)?.focus({ preventScroll: true });
  };
  useKeys(checked ? {} : Object.fromEntries(order.map((option, i) => [String(i + 1), () => choose(option)])));

  return (
    <>
      <h2 ref={heading} tabIndex={-1} lang="de" className="text-xl outline-none">{question.question}</h2>
      {translation && <p className="mt-1.5 text-muted">{translation.question}</p>}
      {question.picture && <div className="mt-4"><Picture question={question} /></div>}
      <div ref={options} className="mt-5">
        <Choices
          name={question.id}
          label={<German>{question.question}</German>}
          options={order.map((option) => ({
            value: String(option),
            label: (
              <>
                <German className="block">{question.options[option]}</German>
                {translation?.options && <span className="block text-[0.95rem] text-muted">{translation.options[option]}</span>}
              </>
            ),
          }))}
          value={value === undefined ? undefined : String(value)}
          onChange={(choice) => onChange(Number(choice))}
          solution={checked ? String(question.correct) : undefined}
          numbered
        />
      </div>
    </>
  );
}
