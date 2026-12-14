import { SpeakerHighIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { speak, useCanSpeak } from '@/providers/speech';

export function Listen({ text }: { text: string }) {
  const { t } = useTranslation();
  if (!useCanSpeak()) return null;
  return (
    <button
      type="button"
      onClick={() => speak(text)}
      aria-label={`${t('common.listen')}: ${text}`}
      title={t('common.listen')}
      className="inline-flex size-11 shrink-0 items-center justify-center press rounded-lg text-focus hover:bg-info-soft"
    >
      <SpeakerHighIcon size={22} />
    </button>
  );
}
