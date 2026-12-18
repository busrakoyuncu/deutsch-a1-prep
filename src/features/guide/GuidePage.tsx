import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { exists } from '@/features/line/stations';
import { useLanguage } from '@/i18n';
import { hueOf } from '@/ui/hue';
import { Dot } from '@/ui/Line';
import { Marker } from '@/ui/Marker';
import { BackLink, Sheet, usePageTitle } from '@/ui/Page';

/** The Fernsehturm as a flat shape. It stands only here, at the end of the line, and never under text. */
const Tower = () => (
  <svg aria-hidden viewBox="0 0 40 160" className="pointer-events-none absolute top-0 right-5 h-[60px] w-auto fill-ink md:right-8 desk:right-12 desk:h-[160px]">
    <rect x="19.4" y="0" width="1.2" height="34" />
    <rect x="18.4" y="30" width="3.2" height="16" />
    <circle cx="20" cy="54" r="10" />
    <path d="M18.6 62h2.8l1.8 88h-6.400z" />
    <path d="M16.800 148h6.400l6.800 12h-20z" />
  </svg>
);

/** The station at the end of the line: how the exam itself works. */
export function GuidePage() {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const blueprint = useBlueprint();
  usePageTitle(t('guide.title'));
  return (
    <div className="relative pb-24">
      <Tower />
      <Sheet>
        <BackLink to="/">{t('line.title')}</BackLink>
        <p className="mt-6 flex items-center gap-2 pr-10 font-semibold md:mt-8"><Dot kind="end" /><span lang="de">{blueprint.name}</span></p>
        <h1 className="mt-1 font-display">{t('guide.title')}</h1>
        <p className="mt-3 text-muted">{t('guide.scoringText', { pass: blueprint.pass, total: blueprint.reportedTotal })}</p>

        {blueprint.blocks.map((block) => (
          <section key={block.id} className="mt-12">
            <h2 className="flex items-baseline justify-between gap-4 border-t-[1.5px] border-ink pt-3 font-sans">
              <span lang="de">{block.modules.map((module) => module.name).join(' + ')}</span>
              <span className="text-base font-normal text-muted tabular-nums">{t('common.minutes', { count: block.minutes })}</span>
            </h2>
            {block.modules.length > 1 && <p className="mt-2">{t('guide.shared', { count: block.minutes })}</p>}
            <ul className="mt-1">
              {block.modules.flatMap((module) => module.parts).map((part) => (
                <li key={part.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 py-3">
                  <span className="flex h-6 items-center"><Marker hue={hueOf(part.id)} /></span>
                  <div>
                    <h3 className="flex flex-wrap items-baseline justify-between gap-x-4">
                      {exists(part.id) ? <Link to={`/station/${part.id}`} className="underline hover:decoration-2">{t(`parts.${part.id}.name`)}</Link> : t(`parts.${part.id}.name`)}
                      <span className="font-normal text-muted tabular-nums">{t('common.points', { points: number(part.points) })}</span>
                    </h3>
                    <p className="mt-0.5">{t(`parts.${part.id}.what`)}</p>
                    <p className="mt-1 text-muted">{t(`tips.${part.id}`)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="mt-12">
          <h2 className="border-t-[1.5px] border-ink pt-3">{t('guide.book')}</h2>
          {blueprint.provider === 'telc' && <p className="mt-2">{t('guide.bookText')}</p>}
          <p className="mt-2">{t('guide.paper')}</p>
          <p className="mt-6 text-sm text-muted">{t('guide.source')}</p>
        </section>
      </Sheet>
    </div>
  );
}
