import { DownloadSimpleIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { createBackup, mergeBackup } from '@/db/backup';
import { db } from '@/db/db';
import { settingsStore, updateSettings, type Settings } from '@/db/local';
import { Button, buttonClass } from '@/ui/Button';
import { Choices } from '@/ui/Choice';
import { Note, type Tone } from '@/ui/Note';
import { Page } from '@/ui/Page';
import { LanguagePicker } from './LanguagePicker';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-line py-6">
    <h2 className="mb-3">{title}</h2>
    {children}
  </section>
);

export function SettingsPage() {
  const { t } = useTranslation();
  const { provider } = settingsStore.use();
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ tone: Tone; text: string }>();

  const save = async () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(await createBackup(db))], { type: 'application/json' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: 'german-a1-progress.json' });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const open = async (chosen: File) => {
    try {
      const count = await mergeBackup(db, await chosen.text());
      setMessage({ tone: 'right', text: count === 0 ? t('settings.importedNone') : t('settings.imported', { count }) });
    } catch {
      setMessage({ tone: 'wrong', text: t('settings.importFailed') });
    }
  };

  return (
    <Page title={t('settings.title')}>
      <Section title={t('settings.language')}><LanguagePicker /></Section>
      <Section title={t('settings.provider')}>
        <Choices
          name="provider"
          label={t('settings.provider')}
          direction="row"
          options={[{ value: 'telc', label: 'telc Deutsch A1' }, { value: 'goethe', label: 'Goethe-Zertifikat A1' }]}
          value={provider}
          onChange={(value) => updateSettings({ provider: value as Settings['provider'] })}
        />
        <p className="mt-3 text-muted">{t('settings.providerHelp')}</p>
      </Section>
      <Section title={t('settings.introduction')}>
        <Link to="/practice/P1" className={buttonClass()}>{t('settings.introductionEdit')}</Link>
      </Section>
      <Section title={t('settings.move')}>
        <p className="max-w-[60ch]">{t('settings.moveText')}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={() => void save()}><DownloadSimpleIcon size={20} aria-hidden />{t('settings.export')}</Button>
          <Button onClick={() => file.current?.click()}><UploadSimpleIcon size={20} aria-hidden />{t('settings.import')}</Button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            aria-label={t('settings.import')}
            className="hidden"
            onChange={(event) => {
              const [chosen] = event.target.files ?? [];
              event.target.value = '';
              if (chosen) void open(chosen);
            }}
          />
        </div>
        <div aria-live="polite" className="mt-4">{message && <Note tone={message.tone} boxed>{message.text}</Note>}</div>
      </Section>
      <Section title={t('settings.voices')}>
        <p className="max-w-[60ch] text-muted">{t('settings.voicesText')} <a href="https://www.openslr.org/94/" className="underline">openslr.org/94</a></p>
      </Section>
    </Page>
  );
}
