import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { exists } from '@/features/part/parts';
import { useLanguage } from '@/i18n';
import { Card } from '@/ui/Card';
import { Mixed } from '@/ui/German';
import { hueOf } from '@/ui/hue';
import { Marker } from '@/ui/Marker';
import { BackLink, Sheet, usePageTitle } from '@/ui/Page';

/** How the exam itself works: one field per block of the exam day. */
export function GuidePage() {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const blueprint = useBlueprint();
  usePageTitle(t('guide.title'));
  return (
    <Sheet className="grid gap-4 pb-24 wide:gap-5">
      <div><BackLink to="/exam">{t('common.overview')}</BackLink></div>
      <div className="inverse rounded-card p-6 md:p-10">
        <p lang="de" className="label">{blueprint.name}</p>
        <h1 className="mt-2">{t('guide.title')}</h1>
        <p className="mt-4 text-muted">{t('guide.scoringText', { pass: blueprint.pass, total: blueprint.reportedTotal })}</p>
      </div>

      {blueprint.blocks.map((block) => {
        const parts = block.modules.flatMap((module) => module.parts);
        const hue = block.modules.length === 1 && parts[0] ? hueOf(parts[0].id) : undefined;
        return (
          <section key={block.id} data-hue={hue} className={`card ${hue ? 'card-tint' : ''}`}>
            <h2 className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span lang="de" className="font-display text-[1.75rem] leading-none font-bold tracking-[-0.035em]">{block.modules.map((module) => module.name).join(' + ')}</span>
              <span className="text-aside font-normal tracking-normal text-muted tabular-nums">{t('common.minutes', { count: block.minutes })}</span>
            </h2>
            {block.modules.length > 1 && <p className="mt-3 text-muted">{t('guide.shared', { count: block.minutes })}</p>}
            <ul className="mt-4 grid gap-1.5">
              {parts.map((part) => (
                <li key={part.id} className="rounded-row bg-inset p-4">
                  <h3 className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <span className="flex items-baseline gap-2">
                      <span className="self-center"><Marker hue={hueOf(part.id)} /></span>
                      {exists(part.id) ? <Link to={`/part/${part.id}`}>{t(`parts.${part.id}.name`)}</Link> : t(`parts.${part.id}.name`)}
                    </span>
                    <span className="text-sm font-normal text-muted tabular-nums">{t('common.points', { points: number(part.points) })}</span>
                  </h3>
                  <p className="mt-1.5">{t(`parts.${part.id}.what`)}</p>
                  <p className="mt-1 text-muted"><Mixed text={t(`tips.${part.id}`)} /></p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <Card label={t('guide.book')}>
        {blueprint.provider === 'telc' && <p><Mixed text={t('guide.bookText')} /></p>}
        <p className="mt-2">{t('guide.paper')}</p>
      </Card>

      <Card label={t('guide.day')}>
        <p>{t('guide.dayId')}</p>
        <p className="mt-2">{t('guide.dayPhone')}</p>
        <p className="mt-2">{t('guide.daySpeaking')}</p>
        <p className="mt-5 text-sm text-muted">{t('guide.source')}</p>
      </Card>
    </Sheet>
  );
}
