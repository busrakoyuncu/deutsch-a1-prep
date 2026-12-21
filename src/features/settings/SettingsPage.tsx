import { DownloadSimpleIcon, TrashIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { recordingUrls } from '@/content/audio';
import { mergeBackup, NotABackup } from '@/db/backup';
import { db } from '@/db/db';
import { settingsStore, updateSettings, type Settings } from '@/db/local';
import { backupOf, eraseProgress } from '@/db/progress';
import { keepRecordings, keptRecordings, offlineAvailable } from '@/providers/offline';
import { ShareBar } from '@/ui/Bar';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Choices } from '@/ui/Choice';
import { Note, type Tone } from '@/ui/Note';
import { Page } from '@/ui/Page';

/** The app without internet: what it keeps by itself, and one button to keep every recording. */
function Offline() {
  const { t } = useTranslation();
  const total = recordingUrls.length;
  const [kept, setKept] = useState(0);
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  useEffect(() => {
    if (offlineAvailable()) void keptRecordings(recordingUrls).then(setKept);
  }, []);

  if (!offlineAvailable()) return <Card label={t('settings.offline')}><p className="text-muted">{t('settings.offlineNot')}</p></Card>;
  const keep = async () => {
    setState('busy');
    const now = await keepRecordings(recordingUrls, setKept).catch(() => -1);
    setState(now === total ? 'idle' : 'failed');
  };
  const all = kept === total;
  return (
    <Card label={t('settings.offline')}>
      <p>{t('settings.offlineText')}</p>
      {!all && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button onClick={() => void keep()} disabled={state === 'busy'}><DownloadSimpleIcon size={20} aria-hidden />{t('settings.offlineKeep')}</Button>
          <span className="text-aside text-muted">{t('settings.offlineSize', { size: __RECORDINGS_MB__ })}</span>
        </div>
      )}
      {/* The bar is only drawn once something is there: an empty one would say nothing. */}
      {kept > 0 && !all && <div className="mt-4"><ShareBar share={kept / total} className="h-2" /></div>}
      <div aria-live="polite" className="mt-4 empty:hidden">
        {all ? <Note tone="right">{t('settings.offlineKept')}</Note> : state === 'busy' ? <p className="text-aside text-muted">{t('settings.offlineKeeping')}</p> : state === 'failed' && <Note tone="error" boxed>{t('settings.offlineFailed')}</Note>}
      </div>
      {kept > 0 && !all && <p className="sr-only">{t('settings.offlineCount', { kept, total })}</p>}
    </Card>
  );
}

/** Deletes the progress of this device. It asks once, because nothing brings the answers back. */
function StartOver() {
  const { t } = useTranslation();
  const [state, setState] = useState<'idle' | 'asking' | 'busy' | 'done' | 'failed'>('idle');
  const start = useRef<HTMLButtonElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  const asking = state === 'asking' || state === 'busy';
  const asked = useRef(false);
  // The button that was pressed goes away, so the focus moves on: to the safe answer, and afterwards back.
  useEffect(() => {
    if (asking) keep.current?.focus();
    else if (asked.current) start.current?.focus();
    asked.current = asking;
  }, [asking]);

  const erase = async () => {
    setState('busy');
    setState(await eraseProgress().then(() => 'done' as const, () => 'failed' as const));
  };
  return (
    <Card label={t('settings.zero')}>
      <p>{t('settings.zeroText')}</p>
      {asking ? (
        <div role="group" aria-labelledby="zero-ask" className="reveal mt-4">
          <p id="zero-ask" className="font-semibold">{t('settings.zeroAsk')}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button ref={keep} onClick={() => setState('idle')} disabled={state === 'busy'}>{t('settings.zeroNo')}</Button>
            <Button onClick={() => void erase()} disabled={state === 'busy'}><TrashIcon size={20} aria-hidden />{t('settings.zeroYes')}</Button>
          </div>
        </div>
      ) : (
        <div className="mt-4"><Button ref={start} onClick={() => setState('asking')}><TrashIcon size={20} aria-hidden />{t('settings.zeroStart')}</Button></div>
      )}
      <div aria-live="polite" className="mt-4 empty:hidden">
        {state === 'done' ? <Note tone="right" boxed>{t('settings.zeroDone')}</Note> : state === 'failed' && <Note tone="error" boxed>{t('settings.zeroFailed')}</Note>}
      </div>
    </Card>
  );
}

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
      <StartOver />
      <Offline />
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
