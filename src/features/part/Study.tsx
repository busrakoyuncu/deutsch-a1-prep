import { CheckIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { StudyCell, StudySection, StudySheet } from '@/content/schema';
import { useLanguage } from '@/i18n';
import { Card } from '@/ui/Card';
import { German, Mixed } from '@/ui/German';
import { Listen } from '@/ui/Listen';
import { Words } from '@/ui/Words';

/** German words inside a muted English explanation keep the ink colour, so the eye finds them. */
export const markGerman = '[&_[lang=de]]:font-medium [&_[lang=de]]:text-ink';

/** A table cell: a plain string is German, a translation is English with German words marked in it. */
function Cell({ cell }: { cell: StudyCell }) {
  const { pick } = useLanguage();
  return typeof cell === 'string' ? <German><Words text={cell} /></German> : <span className={markGerman}><Mixed text={pick(cell)} /></span>;
}

/** Rows of a table as inset patches, like every other list in the app: no lines between cells. */
function Table({ table }: { table: NonNullable<StudySection['table']> }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      {/* The page lets typed text break anywhere. A table would then squeeze its columns down to single letters, so here words stay whole. */}
      <table className="w-full border-separate border-spacing-y-1.5 text-left text-[0.9375rem] wrap-break-word sm:text-base">
        <thead>
          <tr>
            {table.head.map((cell, i) => (
              <th key={i} scope="col" className="px-2 pb-0.5 text-sm font-semibold text-muted first:pl-3 sm:px-3 sm:first:pl-4">
                <Cell cell={cell} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => {
                // Narrow padding on a phone, so three or four columns fit without scrolling sideways.
                const look = `bg-inset px-2 py-2.5 align-top first:rounded-l-row first:pl-3 last:rounded-r-row last:pr-3 sm:px-3 sm:first:pl-4 sm:last:pr-4 ${j === 0 ? 'font-semibold' : ''}`;
                return j === 0
                  ? <th key={j} scope="row" className={look}><Cell cell={cell} /></th>
                  : <td key={j} className={look}><Cell cell={cell} /></td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Section({ section, listen }: { section: StudySection; listen: boolean }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const lines = section.lines ?? [];
  // Single words and short phrases sit two to a row where there is room. Sentences get the whole width.
  const short = lines.every((line) => line.de.length <= 26 && pick(line.meaning).length <= 34);
  return (
    <Card label={<Mixed text={pick(section.title)} />}>
      <div className="grid gap-4">
        {section.text && <p className={`text-muted ${markGerman}`}><Mixed text={pick(section.text)} /></p>}
        {lines.length > 0 && (
          <ul className={`grid gap-1.5 ${short ? 'sm:grid-cols-2' : ''}`}>
            {lines.map((line) => (
              <li key={line.de} className="flex items-center gap-2 rounded-row bg-inset px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span lang="de" className="block text-lg leading-[1.4] font-semibold whitespace-pre-line"><Words text={line.de} /></span>
                  <span className={`block text-sm text-muted ${markGerman}`}><Mixed text={pick(line.meaning)} /></span>
                </span>
                {listen && <span className="-my-1 -mr-2 flex"><Listen text={line.de} /></span>}
              </li>
            ))}
          </ul>
        )}
        {section.table && <Table table={section.table} />}
        {section.mistakes && (
          <ul className="grid gap-1.5">
            {section.mistakes.map((mistake) => (
              <li key={mistake.wrong} className="rounded-row bg-inset px-4 py-3">
                <p className="flex items-baseline gap-2 text-muted">
                  <XIcon size={14} weight="bold" className="shrink-0 translate-y-0.5" aria-hidden />
                  <span><span className="sr-only">{t('common.wrong')}: </span><German className="line-through decoration-1">{mistake.wrong}</German></span>
                </p>
                <p className="mt-1 flex items-baseline gap-2 text-lg leading-[1.4] font-semibold">
                  <CheckIcon size={14} weight="bold" className="shrink-0 translate-y-0.5" aria-hidden />
                  <span className="whitespace-pre-line"><span className="sr-only">{t('common.right')}: </span><German><Words text={mistake.right} /></German></span>
                </p>
                <p className={`mt-1 text-sm text-muted ${markGerman}`}><Mixed text={pick(mistake.why)} /></p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

/** The study material of a part, topic or rule: one neutral field per point, each with its own quiet label. With `listen`, every German line can be heard. */
export function Study({ sheet, listen = false }: { sheet: StudySheet | undefined; listen?: boolean }) {
  if (!sheet) return null;
  return sheet.sections.map((section) => <Section key={section.title.en} section={section} listen={listen} />);
}
