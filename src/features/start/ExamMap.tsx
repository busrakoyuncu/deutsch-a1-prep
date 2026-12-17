import { PlayIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { availableParts, practiceItems } from '@/content/loader';
import type { Blueprint } from '@/content/schema';
import type { ModuleEstimate, ScoreEstimate } from '@/core/mastery';
import { rounds } from '@/core/suggest';
import { roundOf, type OpenRound } from '@/features/session/store';
import { useLanguage } from '@/i18n';
import type { Hue } from '@/ui/hue';
import { MapBlock, MapRow } from '@/ui/MapBlock';
import { useRange } from '@/ui/useRange';
import { useRoundProgress } from './useRoundProgress';

type Part = ModuleEstimate['parts'][number];

/** Parts worth less than this are too low on a phone for a second line. */
const LINE_FROM = 4;

function Block({ part: { id, points, mastery }, open, onStart }: { part: Part; open: OpenRound | undefined; onStart: () => void }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const range = useRange();
  const progressOf = useRoundProgress();
  const there = availableParts.includes(id);
  const status = open ? t('start.status.open', { progress: progressOf(open) })
    : id === 'P1' ? t('start.status.unscored')
    : !there ? t('start.status.later')
    : mastery.enough ? t('start.status.known', { range: range(mastery.low * points, mastery.high * points) })
    : t(mastery.answered > 0 ? 'start.status.few' : 'start.status.new');
  const minutes = there && rounds[id]?.minutes;
  const time = minutes && t('start.minutes', { count: minutes });
  const choices = (id === 'S1' || id === 'S2') && t(`start.choose${id}`, { count: practiceItems(id).length });

  return (
    <MapBlock
      worth={points}
      low={mastery.enough ? mastery.low : 0}
      high={mastery.enough ? mastery.high : 0}
      go={id === 'P1' ? '/practice/P1' : there ? onStart : undefined}
      className="flex flex-col items-stretch px-3 py-2 lg:px-3.5 lg:py-3"
      beside={choices && (
        <Link to={`/practice/${id}`} aria-label={choices} className="absolute right-2 bottom-1 inline-flex min-h-9 items-center px-1.5 text-[0.9rem] underline hover:no-underline lg:bottom-1.5">
          <span className="lg:hidden">{t('start.choose')}</span><span className="hidden lg:inline">{choices}</span>
        </Link>
      )}
    >
      <span className="flex items-baseline justify-between gap-2 font-bold">
        {t(`parts.${id}.name`)}
        <span className="shrink-0 tabular-nums"><span aria-hidden>{number(points)}</span><span className="sr-only">{t('common.points', { points: number(points) })}</span></span>
      </span>
      <span className={`text-[0.9rem] leading-snug ${points < LINE_FROM ? 'hidden lg:block' : ''}`}>{status}{!open && time && <span className="lg:hidden"> · {time}</span>}</span>
      {time && <span className="mt-auto hidden items-center gap-1.5 text-[0.9rem] font-semibold lg:flex"><PlayIcon size={14} weight="fill" aria-hidden />{time}</span>}
    </MapBlock>
  );
}

/** "20 min", or "45 min with Schreiben" where two skills share their time. */
function Time({ blueprint, module }: { blueprint: Blueprint; module: string }) {
  const { t } = useTranslation();
  const block = blueprint.blocks.find(({ modules }) => modules.some(({ id }) => id === module));
  if (!block) return null;
  const other = block.modules.find(({ id }) => id !== module)?.name;
  return other ? t('start.shared', { count: block.minutes, other }) : t('start.minutes', { count: block.minutes });
}

export function ExamMap({ estimate, open, onStart }: { estimate: ScoreEstimate; open: OpenRound[]; onStart: (key: string) => void }) {
  const { t } = useTranslation();
  const blueprint = useBlueprint();
  const keys = [['bg-hue', 'yours'], ['bg-mid', 'possible'], ['bg-soft ring-1 ring-line ring-inset', 'left']] as const;
  return (
    <section aria-label={t('start.map')}>
      <div className="grid gap-5 lg:gap-1.5">
        {estimate.modules.map(({ id, name, parts }) => (
          <div key={id} data-hue={id} className="grid gap-1.5 lg:grid-cols-[10rem_1fr] lg:gap-4">
            <div className="flex items-baseline justify-between gap-3 lg:block lg:py-2">
              <h2 lang="de" className="shrink-0 text-xl">{name}</h2>
              <p className="text-right text-[0.95rem] text-muted lg:text-left">
                <span className="lg:block">{t(`start.skills.${id as Exclude<Hue, 'civics'>}`)}</span><span className="lg:hidden"> · </span><Time blueprint={blueprint} module={id} />
              </p>
            </div>
            <MapRow columns={parts.map(({ points }) => `${points}fr`).join(' ')}>
              {parts.map((part) => <Block key={part.id} part={part} open={roundOf(open, part.id)} onStart={() => onStart(part.id)} />)}
            </MapRow>
          </div>
        ))}
      </div>
      <div className="mt-4 text-[0.95rem] text-muted lg:ml-44">
        <ul className="flex flex-wrap gap-x-5 gap-y-1">
          <li>{t('start.each', { count: estimate.modules[0]?.points })}</li>
          {estimate.outOf > 0 && keys.map(([look, key]) => <li key={key} data-hue="hoeren" className="flex items-center gap-2"><span aria-hidden className={`h-3.5 w-6 rounded-sm ${look}`} />{t(`start.${key}`)}</li>)}
        </ul>
        {estimate.outOf > 0 && <p className="mt-1">{t('start.estimate')}</p>}
        {blueprint.conversion && <p className="mt-1">{t('start.goethe', { total: estimate.total, pass: Math.ceil(blueprint.pass / blueprint.conversion.factor - 0.5) })}</p>}
      </div>
    </section>
  );
}
