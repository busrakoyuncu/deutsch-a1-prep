import { DownloadSimpleIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { mergeBackup, NotABackup } from '@/db/backup';
import { db } from '@/db/db';
import { settingsStore, updateSettings, type Settings } from '@/db/local';
import { backupOf } from '@/db/progress';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Choices } from '@/ui/Choice';
import { Note, type Tone } from '@/ui/Note';
import { Page } from '@/ui/Page';

export function SettingsPage() {
  const { t } = useTranslation();
  const { provider } = settingsStore.use();
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ tone: Tone; text: string }>();

  const save = async () => {
    const { backup, complete } = await backupOf();
    // Nothing could be read and nothing was kept elsewhere: an empty file would look like a backup and be none.
    if (!complete && backup.attempts.length + backup.reviews.length === 0) return setMessage({ tone: 'error', text: t('settings.exportFailed') });
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: 'german-a1-progress.json' });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setMessage(complete ? undefined : { tone: 'info', text: t('settings.exportPartial') });
  };
  const open = async (chosen: File) => {
    try {
      const count = await mergeBackup(db, await chosen.text());
      setMessage({ tone: 'right', text: count === 0 ? t('settings.importedNone') : t('settings.imported', { count }) });
    } catch (error) {
      // Either the file is not one of ours, or it is and the browser could not store what is in it.
      setMessage({ tone: 'error', text: t(error instanceof NotABackup ? 'settings.importFailed' : 'settings.importNotKept') });
    }
  };

  return (
    <Page title={t('settings.title')}>
      <div className="grid gap-4 wide:gap-5">
      <Card label={t('settings.provider')}>
        <Choices
          name="provider"
          label={t('settings.provider')}
          direction="row"
          options={[{ value: 'telc', label: 'telc Deutsch A1' }, { value: 'goethe', label: 'Goethe-Zertifikat A1' }]}
          value={provider}
          onChange={(value) => updateSettings({ provider: value as Settings['provider'] })}
        />
        <p className="mt-3 text-aside text-muted">{t('settings.providerHelp')}</p>
      </Card>
      <Card label={t('settings.move')}>
        <p>{t('settings.moveText')}</p>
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
        <div aria-live="polite" className="mt-4 empty:hidden">{message && <Note tone={message.tone} boxed>{message.text}</Note>}</div>
      </Card>
      <Card label={t('settings.speech')}>
        <p className="text-muted">{t('settings.speechText')}</p>
      </Card>
      <Card label={t('settings.voices')}>
        <p className="text-muted">{t('settings.voicesText')} <a href="https://www.openslr.org/94/" className="underline">openslr.org/94</a></p>
      </Card>
      </div>
    </Page>
  );
}
