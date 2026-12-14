import { useTranslation } from 'react-i18next';
import { introductionSentences, spelled, type IntroductionData } from '@/core/introduction';
import { settingsStore, updateSettings } from '@/db/local';
import { ExtraKeys } from '@/ui/ExtraKeys';
import { German } from '@/ui/German';
import { Listen } from '@/ui/Listen';

const fields: { key: keyof IntroductionData; hint?: 'hintCountry' | 'hintLanguages' | 'hintJob' | 'hintHobby'; german?: boolean }[] = [
  { key: 'name' }, { key: 'age' }, { key: 'country', hint: 'hintCountry', german: true }, { key: 'city' },
  { key: 'languages', hint: 'hintLanguages', german: true }, { key: 'job', hint: 'hintJob', german: true }, { key: 'hobby', hint: 'hintHobby', german: true },
];

/** Every change is saved at once, so there is no save button. */
export function IntroductionForm() {
  const { t } = useTranslation();
  const { introduction } = settingsStore.use();
  const sentences = introductionSentences(introduction);

  return (
    <div className="grid items-start gap-10 md:grid-cols-2">
      <form onSubmit={(event) => event.preventDefault()} className="grid gap-4">
        {fields.map(({ key, hint, german }) => (
          <div key={key}>
            <label htmlFor={`intro-${key}`} className="font-semibold">{t(`intro.${key}`)}</label>
            <input
              id={`intro-${key}`}
              type="text"
              inputMode={key === 'age' ? 'numeric' : undefined}
              lang={german ? 'de' : undefined}
              value={introduction[key]}
              onChange={(event) => updateSettings({ introduction: { ...introduction, [key]: event.target.value } })}
              placeholder={hint && t(`intro.${hint}`)}
              autoComplete="off"
              spellCheck={false}
              className="mt-1 block min-h-11 w-full rounded-lg border border-edge bg-surface px-3 py-2 placeholder:text-muted"
            />
          </div>
        ))}
        <ExtraKeys />
        <p className="text-[0.95rem] text-muted">{t('intro.private')}</p>
      </form>
      <section aria-live="polite">
        <h2>{t('intro.result')}</h2>
        {sentences.length === 0 ? (
          <p className="mt-2 text-muted">{t('intro.empty')}</p>
        ) : (
          <>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {sentences.map((sentence) => (
                <li key={sentence} className="flex min-h-12 items-center justify-between gap-2 py-1 text-lg"><German>{sentence}</German><Listen text={sentence} /></li>
              ))}
            </ul>
            <p className="mt-4 text-muted">{t('intro.practise')}</p>
          </>
        )}
        {introduction.name.trim() !== '' && (
          <>
            <p className="mt-6">{t('intro.spell')}</p>
            <p lang="de" className="mt-2 text-xl font-bold">{spelled(introduction.name)}</p>
          </>
        )}
      </section>
    </div>
  );
}
