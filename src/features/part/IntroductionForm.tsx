import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { checkIntroduction, introductionSentences, spelled, type IntroductionData, type IntroductionFinding } from '@/core/introduction';
import { settingsStore, updateSettings } from '@/db/local';
import { SayBox } from '@/features/trainers/SayBox';
import { Button } from '@/ui/Button';
import { ExtraKeys } from '@/ui/ExtraKeys';
import { Card } from '@/ui/Card';
import { German, Mixed } from '@/ui/German';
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

const toneOf = ({ verdict, order }: IntroductionFinding) => (order ? 'wrong' : verdict === 'good' ? 'right' : 'info');

/** The introduction said aloud (or typed), compared with the sentences above. It gives no points: nobody can fail their own introduction. */
export function IntroductionSpeaking() {
  const { t } = useTranslation();
  const { introduction } = settingsStore.use();
  const [said, setSaid] = useState('');
  const [findings, setFindings] = useState<IntroductionFinding[]>();
  const ready = introductionSentences(introduction).length > 0;
  const check = () => {
    if (ready && said.trim() !== '') setFindings(checkIntroduction(introduction, said));
  };
  return (
    <Card label={t('intro.say')}>
      {ready ? (
        <>
          <p className="mb-5">{t('intro.sayText')}</p>
          <SayBox
            label={t('intro.sayLabel')}
            rows={4}
            value={said}
            onChange={(text) => {
              setSaid(text);
              // What was found belongs to the old text.
              setFindings(undefined);
            }}
            onSubmit={check}
          />
          <div className="mt-5 flex flex-wrap gap-3">
            <Button onClick={check} disabled={said.trim() === ''}>{t('common.check')}</Button>
          </div>
          <div aria-live="polite">
            {findings && (
              <>
                <p className="mt-6 font-semibold">{t(findings.every((finding) => toneOf(finding) === 'right') ? 'intro.allHeard' : 'intro.someHeard')}</p>
                <ul className="mt-4 grid gap-3">
                  {findings.map((finding) => (
                    <li key={finding.key}>
                      <Note tone={toneOf(finding)}>
                        <German className="font-semibold">{finding.sentence}</German>
                        <span className="block text-muted">{t(`intro.heard.${finding.verdict}`)}</span>
                        {finding.order && (
                          <span className="mt-1 block">
                            <Mixed text={t(`message.order.${finding.order.issue}`)} />
                            <span lang="de" className="block text-muted">{finding.order.said}</span>
                            {finding.order.suggestion && <span lang="de" className="block font-semibold">→ {finding.order.suggestion}</span>}
                          </span>
                        )}
                      </Note>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 text-sm text-muted">{t('speaking.limits')}</p>
              </>
            )}
          </div>
        </>
      ) : (
        <p className="text-muted">{t('intro.sayEmpty')}</p>
      )}
    </Card>
  );
}
