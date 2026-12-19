import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { introductionSentences, spelled, type IntroductionData } from '@/core/introduction';
import { settingsStore, updateSettings } from '@/db/local';
import { ExtraKeys } from '@/ui/ExtraKeys';
import { Card } from '@/ui/Card';
import { German } from '@/ui/German';
import { Listen } from '@/ui/Listen';
import { Note } from '@/ui/Note';

const fields: { key: keyof IntroductionData; hint?: 'hintCountry' | 'hintLanguages' | 'hintJob' | 'hintHobby'; german?: boolean }[] = [
  { key: 'name' }, { key: 'age' }, { key: 'country', hint: 'hintCountry', german: true }, { key: 'city' },
  { key: 'languages', hint: 'hintLanguages', german: true }, { key: 'job', hint: 'hintJob', german: true }, { key: 'hobby', hint: 'hintHobby', german: true },
];

/** Every change is saved at once, so there is no save button. */
export function IntroductionForm() {
  const { t } = useTranslation();
  const { introduction } = settingsStore.use();
  // False once the browser has refused to keep a sentence: the page then says so in place of "stored on this device".
  const [kept, setKept] = useState(true);
  return (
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
            onChange={(event) => setKept(updateSettings({ introduction: { ...introduction, [key]: event.target.value } }))}
            placeholder={hint && t(`intro.${hint}`)}
            autoComplete="off"
            spellCheck={false}
            className="field mt-1 block w-full"
          />
        </div>
      ))}
      <ExtraKeys />
      {kept ? <p className="text-sm text-muted">{t('intro.private')}</p> : <Note tone="error" boxed>{t('intro.notKept')}</Note>}
    </form>
  );
}

export function IntroductionSentences() {
  const { t } = useTranslation();
  const { introduction } = settingsStore.use();
  const sentences = introductionSentences(introduction);
  return (
    <Card label={t('intro.result')}>
      {sentences.length === 0 ? (
        <p className="text-muted">{t('intro.empty')}</p>
      ) : (
        <>
          <ul className="grid gap-1.5">
            {sentences.map((sentence) => (
              <li key={sentence} className="flex min-h-12 items-center justify-between gap-2 rounded-row bg-inset py-1 pr-1 pl-4 text-lg leading-[1.4] font-semibold"><German>{sentence}</German><Listen text={sentence} /></li>
            ))}
          </ul>
          <p className="mt-4 text-muted">{t('intro.practise')}</p>
        </>
      )}
      {introduction.name.trim() !== '' && (
        <>
          <p className="mt-6">{t('intro.spell')}</p>
          <p lang="de" className="mt-2 text-xl font-semibold">{spelled(introduction.name)}</p>
        </>
      )}
    </Card>
  );
}
