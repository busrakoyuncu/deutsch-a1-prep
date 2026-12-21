import { useTranslation } from 'react-i18next';
import type { ExamPart } from '@/content/schema';
import { notesOf } from '@/content/notes';
import { useLanguage } from '@/i18n';
import { Card } from '@/ui/Card';
import { Mixed } from '@/ui/German';
import { markGerman } from './Study';

/** The work notes of a part: a number, one bold sentence, a little more, and German examples on their own light patch. */
export function Notes({ part }: { part: ExamPart }) {
  const { t } = useTranslation();
  const { number, pick } = useLanguage();
  const notes = notesOf(part);
  if (notes.length === 0) return null;
  return (
    <Card label={t('partPage.notes')}>
      <ol className="grid gap-7">
        {notes.map((note, i) => (
          <li key={i} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3">
            <span aria-hidden className="flex size-7 items-center justify-center rounded-full bg-ink text-sm leading-none font-semibold text-paper tabular-nums">{number(i + 1)}</span>
            <div>
              <p className="text-[1.0625rem] leading-snug font-semibold"><Mixed text={pick(note.point)} /></p>
              {note.more && <p className={`mt-1.5 text-muted ${markGerman}`}><Mixed text={pick(note.more)} /></p>}
              {note.examples && (
                <div className="mt-3 grid gap-1.5">
                  {note.examples.map((example) => (
                    <p key={example.de} className="rounded-row bg-inset px-4 py-3">
                      <span lang="de" className="block text-lg leading-[1.4] font-semibold">{example.de}</span>
                      <span className="block text-sm text-muted">{pick(example.meaning)}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
