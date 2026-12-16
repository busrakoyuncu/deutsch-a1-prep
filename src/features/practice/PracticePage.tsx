import { CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useBlueprint } from '@/content/exam';
import type { ExamPart } from '@/content/schema';
import { partPointsOf } from '@/core/scoring';
import { useProgress } from '@/db/progress';
import { LevelCheck } from '@/features/session/LevelCheck';
import { useLanguage } from '@/i18n';
import { Page } from '@/ui/Page';
import { PartBadge } from '@/ui/PartBadge';

const groups: { key: 'writing' | 'listening' | 'reading' | 'speaking' | 'basics'; german: boolean; parts: ExamPart[] }[] = [
  { key: 'writing', german: true, parts: ['S2', 'S1'] },
  { key: 'listening', german: true, parts: ['H1', 'H2', 'H3'] },
  { key: 'reading', german: true, parts: ['L1', 'L2', 'L3'] },
  { key: 'speaking', german: true, parts: ['P1'] },
  { key: 'basics', german: false, parts: ['grammar', 'vocab'] },
];

export function PracticePage() {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const blueprint = useBlueprint();
  const progress = useProgress();
  return (
    <Page title={t('practice.title')}>
      <div className="grid gap-9">
        {groups.map((group) => (
          <section key={group.key}>
            <h2 lang={group.german ? 'de' : undefined} className="mb-1">{t(`practice.${group.key}`)}</h2>
            <ul className="divide-y divide-line border-y border-line">
              {group.parts.map((part) => {
                const points = partPointsOf(blueprint, part);
                return (
                  <li key={part}>
                    <Link to={`/practice/${part}`} className="-mx-3 flex items-start gap-4 press-row rounded-lg px-3 py-3.5 hover:bg-line/60">
                      <PartBadge part={part} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="font-semibold">{t(`parts.${part}.name`)}</span>
                          {points > 0 && <span className="shrink-0 text-muted tabular-nums">{t('common.points', { points: number(points) })}</span>}
                        </span>
                        <span className="block text-[0.95rem] text-muted">{t(`parts.${part}.what`)}</span>
                      </span>
                      <CaretRightIcon size={18} aria-hidden className="mt-1 shrink-0 text-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {progress && <LevelCheck progress={progress} />}
        <p className="text-muted">{t('practice.later')}</p>
      </div>
    </Page>
  );
}
