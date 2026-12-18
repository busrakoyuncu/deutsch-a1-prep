import { useTranslation } from 'react-i18next';
import type { ExamPart } from '@/content/schema';
import { notesOf } from '@/content/notes';
import { useLanguage } from '@/i18n';

/** The work notes of a station: a number, one bold sentence, a little more, and German examples behind a rule in the skill colour. */
export function Notes({ part }: { part: ExamPart }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const notes = notesOf(part);
  if (notes.length === 0) return null;
  return (
    <section aria-labelledby="notes" className="mt-12">
      <h2 id="notes" className="border-t-[1.5px] border-ink pt-3">{t('station.notes')}</h2>
      <ol className="mt-2">
        {notes.map((note, i) => (
          <li key={i} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2 py-4">
            <span aria-hidden className="font-display text-2xl leading-7 font-semibold tabular-nums">{number(i + 1)}</span>
            <div>
              <p className="font-semibold">{note.point.en}</p>
              {note.more && <p className="mt-1 text-muted">{note.more.en}</p>}
              {note.examples?.map((example) => (
                <p key={example.de} className="relative mt-3 pl-4">
                  <span aria-hidden className="keyline absolute inset-y-0 left-0 w-[3px] bg-hue" />
                  <span lang="de" className="block text-lg leading-[1.4] font-semibold">{example.de}</span>
                  <span className="block text-sm text-muted">{example.meaning.en}</span>
                </p>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
