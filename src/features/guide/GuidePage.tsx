import { useTranslation } from 'react-i18next';
import { useBlueprint } from '@/content/exam';
import { useLanguage } from '@/i18n';
import { Page } from '@/ui/Page';
import { PartBadge } from '@/ui/PartBadge';

export function GuidePage() {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const blueprint = useBlueprint();
  return (
    <Page
      title={t('guide.title')}
      lead={blueprint.name}
      aside={(
        <div className="grid gap-8">
          <section>
            <h2>{t('guide.scoring')}</h2>
            <p className="mt-1">{t('guide.scoringText', { pass: blueprint.pass, total: blueprint.reportedTotal })}</p>
          </section>
          <section>
            <h2>{t('guide.book')}</h2>
            {blueprint.provider === 'telc' && <p className="mt-1">{t('guide.bookText')}</p>}
            <p className="mt-2">{t('guide.paper')}</p>
          </section>
          <p className="text-muted">{t('guide.source')}</p>
        </div>
      )}
    >
      <div className="grid gap-10">
        {blueprint.blocks.map((block) => (
          <section key={block.id}>
            <h2 className="flex items-baseline justify-between gap-4">
              <span lang="de">{block.modules.map((module) => module.name).join(' + ')}</span>
              <span className="text-base font-normal text-muted tabular-nums">{t('common.minutes', { count: block.minutes })}</span>
            </h2>
            {block.modules.length > 1 && <p className="mt-2 max-w-[65ch]">{t('guide.shared', { count: block.minutes })}</p>}
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {block.modules.flatMap((module) => module.parts).map((part) => (
                <li key={part.id} className="flex gap-4 py-4">
                  <PartBadge part={part.id} />
                  <div className="min-w-0 flex-1">
                    <h3 className="flex flex-wrap items-baseline justify-between gap-x-4">
                      {t(`parts.${part.id}.name`)}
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
      </div>
    </Page>
  );
}
