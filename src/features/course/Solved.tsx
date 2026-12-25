import type { ReactNode } from 'react';
import { CheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { markGerman } from '@/features/part/Study';
import { Mixed } from '@/ui/German';
import { Listen } from '@/ui/Listen';
import { Words } from '@/ui/Words';

/** An exercise that was answered right: the whole German sentence, what it means, and why it is so. */
export function Solved({ line, passages = [], meaning, note, why }: { line: string; passages?: string[]; meaning: string; note?: ReactNode; why?: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-start gap-3">
      <CheckIcon size={18} weight="bold" className="mt-1.5 shrink-0 text-good" aria-label={t('common.right')} />
      <div className={`min-w-0 flex-1 ${markGerman}`}>
        <p lang="de" className="text-lg leading-snug font-semibold"><Words text={line} passages={passages} /></p>
        <p className="text-sm text-muted"><Mixed text={meaning} /></p>
        {note && <p className="mt-1 text-sm">{note}</p>}
        {why && <p className="mt-1 text-sm text-muted"><Mixed text={why} /></p>}
      </div>
      <Listen text={line} />
    </div>
  );
}
