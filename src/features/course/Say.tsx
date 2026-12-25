import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CourseTopic } from '@/content/course-schema';
import { saidAs } from '@/core/speaking';
import { hasWords } from '@/core/writing';
import { SayBox } from '@/features/trainers/SayBox';
import { useLanguage } from '@/i18n';
import { Button } from '@/ui/Button';
import { German } from '@/ui/German';
import { Listen } from '@/ui/Listen';
import { Note } from '@/ui/Note';

/** One sentence after the other to say aloud. The microphone writes what it hears, and that is compared with the sentence. */
export function Say({ lines }: { lines: CourseTopic['say'] }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const [at, setAt] = useState(0);
  const [heard, setHeard] = useState('');
  const [result, setResult] = useState<'right' | 'wrong'>();
  const line = lines[at]!;
  // Only the words count here. A microphone knows no umlauts that sound alike and no capitals.
  const check = () => hasWords(heard) && setResult(saidAs(heard, line.de) ? 'right' : 'wrong');
  const next = () => {
    setAt((at + 1) % lines.length);
    setHeard('');
    setResult(undefined);
  };
  return (
    <div className="grid gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p lang="de" data-say className="text-xl leading-snug font-semibold">{line.de}</p>
          <p className="text-muted">{pick(line.meaning)}</p>
        </div>
        <Listen text={line.de} />
      </div>
      <SayBox key={at} label={t('course.youSaid')} value={heard} onChange={(text) => { setHeard(text); setResult(undefined); }} onSubmit={check} rows={1} shortcut={false} again={result !== undefined} />
      <div aria-live="polite" className="empty:hidden">
        {result === 'right' && <Note tone="right">{t('common.right')}</Note>}
        {result === 'wrong' && <Note tone="wrong">{t('course.heardOther')} <German className="font-semibold">{line.de}</German></Note>}
      </div>
      <p className="flex flex-wrap items-center gap-2">
        <Button onClick={check} disabled={!hasWords(heard)}>{t('common.check')}</Button>
        {lines.length > 1 && <button type="button" className="chip" onClick={next}>{t('course.nextSentence')}</button>}
      </p>
    </div>
  );
}
