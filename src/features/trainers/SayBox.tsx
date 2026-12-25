import { MicrophoneIcon, StopIcon } from '@phosphor-icons/react';
import { useId, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { settingsStore, updateSettings } from '@/db/local';
import { useDictation } from '@/providers/dictation';
import { useKeys } from '@/ui/useKeys';

/** Where something is said: a microphone that writes what it hears into a text field, and the field to type in or to correct. */
export function SayBox({ label, value, onChange, onHeard, onSubmit, rows = 2, shortcut = true, again = false, className = '' }: {
  label: string;
  value: string;
  onChange: (text: string, spoken: boolean) => void;
  /** Runs at the first sound of the voice, before any word is known. */
  onHeard?: () => void;
  onSubmit: () => void;
  rows?: number;
  /** The key M starts and stops the microphone. Off where the page has other fields and buttons. */
  shortcut?: boolean;
  /** The text was checked and is not right. The microphone then starts from an empty field instead of adding to it. */
  again?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const id = useId();
  const { micUsed } = settingsStore.use();
  const { supported, once, listening, problem, start, stop, cancel } = useDictation((text) => onChange(text, true), () => onHeard?.());

  const toggle = () => {
    if (!supported) return;
    if (listening) return stop();
    if (!micUsed) updateSettings({ micUsed: true });
    start(again ? '' : value);
  };
  useKeys(shortcut ? { m: toggle } : {});

  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (!event.repeat) onSubmit();
  };

  return (
    <div className={className}>
      <label htmlFor={id} className="font-semibold">{label}</label>
      <div className="mt-2 flex items-start gap-3">
        {supported && (
          <button
            type="button"
            onClick={toggle}
            aria-pressed={listening}
            aria-label={t(listening ? 'speaking.micStop' : 'speaking.mic')}
            title={t(listening ? 'speaking.micStop' : 'speaking.mic')}
            className={`inline-flex size-14 shrink-0 items-center justify-center rounded-full press ${listening ? 'bg-hue text-on-hue' : 'bg-ink text-paper hover:bg-ink-hover'}`}
          >
            {listening ? <StopIcon size={22} weight="fill" aria-hidden /> : <MicrophoneIcon size={24} weight="fill" aria-hidden />}
          </button>
        )}
        <textarea
          id={id}
          lang="de"
          rows={rows}
          value={value}
          onChange={(event) => {
            // Typing takes over: what the microphone hears from now on would overwrite it.
            if (listening) cancel();
            onChange(event.target.value, false);
          }}
          onKeyDown={keyDown}
          autoCorrect="off"
          spellCheck={false}
          className="field block min-h-14 w-full min-w-0 flex-1 resize-none text-lg leading-snug"
        />
      </div>
      <p aria-live="polite" className="mt-2 text-sm text-muted">
        {listening ? t(once ? 'speaking.listeningOnce' : 'speaking.listening') : problem ? t(`speaking.problem.${problem}`) : t(supported ? 'speaking.hint' : 'speaking.noMic')}
      </p>
      {/* Said before the microphone is used for the first time, and kept in the settings. */}
      {supported && !micUsed && <p className="mt-1 text-sm text-muted">{t('speaking.notice')}</p>}
    </div>
  );
}
