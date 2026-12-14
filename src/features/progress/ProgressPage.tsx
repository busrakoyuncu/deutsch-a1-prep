import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { availableParts } from '@/content/loader';
import type { ExamPart } from '@/content/schema';
import { estimateScore, weakSpots } from '@/core/mastery';
import { useProgress } from '@/db/progress';
import { useLanguage } from '@/i18n';
import { buttonClass } from '@/ui/Button';
import { Page } from '@/ui/Page';
import { PartBadge } from '@/ui/PartBadge';

const half = (value: number) => Math.round(value * 2) / 2;
const partFor = (tag: string): ExamPart => (tag.startsWith('form.') ? 'S1' : tag.startsWith('order.') ? 'grammar' : 'S2');

export function ProgressPage() {
  const { t, i18n } = useTranslation();
  const { number } = useLanguage();
  const blueprint = useBlueprint();
  const progress = useProgress();
  if (!progress) return <Page title={t('progress.title')}>{null}</Page>;

  const estimate = estimateScore(blueprint, progress.attempts);
  const weak = weakSpots(progress.attempts).filter(({ tag }) => i18n.exists(`tags.${tag}`));
  // Both providers require the same 36 raw points. At Goethe they are reported as 60 of 100.
  const pass = blueprint.conversion ? Math.ceil(blueprint.pass / blueprint.conversion.factor - 0.5) : blueprint.pass;

  return (
    <Page title={t('progress.title')}>
      {estimate.outOf === 0 ? (
        <p className="max-w-[60ch] text-lg">{t('progress.none')}</p>
      ) : (
        <>
          <p className="max-w-[52ch] text-xl leading-snug font-semibold">{t('progress.range', { low: number(estimate.low), high: number(estimate.high), outOf: number(estimate.outOf) })}</p>
          <p className="mt-2 max-w-[60ch] text-muted">{t('progress.rangeNote', { pass: number(pass), total: blueprint.rawTotal })}</p>
        </>
      )}

      <table className="mt-10 w-full border-y border-line">
        <thead className="sr-only"><tr><th>{t('progress.part')}</th><th>{t('progress.estimate')}</th></tr></thead>
        <tbody className="divide-y divide-line">
          {estimate.parts.map(({ id, mastery, points }) => {
            const range = t('common.pointsOf', { points: `${number(half(mastery.low * points))}–${number(half(mastery.high * points))}`, max: number(points) });
            return (
              <tr key={id}>
                <th scope="row" className="py-3 pr-4 text-left font-normal"><span className="flex items-center gap-3"><PartBadge part={id} />{t(`parts.${id}.name`)}</span></th>
                <td className={`py-3 text-right tabular-nums ${mastery.enough ? 'font-semibold' : 'text-muted'}`}>
                  {mastery.enough ? range : availableParts.includes(id) ? t('progress.notEnough') : t(id === 'P1' ? 'progress.unscored' : 'progress.later')}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {estimate.parts.some(({ id, mastery }) => id === 'S2' && mastery.enough) && <p className="mt-3 text-muted">{t('progress.selfRated')}</p>}

      {weak.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-1">{t('progress.weak')}</h2>
          <ul className="divide-y divide-line border-y border-line">
            {weak.map(({ tag, count }) => (
              <li key={tag} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="min-w-0 flex-1">{i18n.t(`tags.${tag}` as 'tags.form.empty')} <span className="whitespace-nowrap text-muted">· {t('progress.times', { count })}</span></span>
                <Link to={`/practice/${partFor(tag)}`} className={buttonClass()}>{t('progress.practise')}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Page>
  );
}
