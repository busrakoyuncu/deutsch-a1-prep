import { useTranslation } from 'react-i18next';
import { levelCheck } from '@/core/suggest';
import type { Progress } from '@/db/progress';
import { Button, type ButtonLook } from '@/ui/Button';
import { useStartSession } from './store';

export function LevelCheck({ progress, look }: { progress: Progress; look?: ButtonLook }) {
  const { t } = useTranslation();
  const { startCheck } = useStartSession();
  return (
    <section>
      <h2>{t('check.title')}</h2>
      <p className="mt-1 max-w-[60ch] text-muted">{t('check.text')}</p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <Button look={look} onClick={() => startCheck(progress)}>{t('check.start')}</Button>
        <span className="text-muted">{t('common.minutes', { count: levelCheck.minutes })}</span>
      </div>
    </section>
  );
}
