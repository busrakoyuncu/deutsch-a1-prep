import { ArrowRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';
import { practiceItems } from '@/content/loader';
import { drillRules, topics } from '@/content/schema';
import { studyOf } from '@/content/study';
import { rounds } from '@/core/suggest';
import { isBegun, statesFor, statesOf } from '@/core/states';
import { useProgress, type Progress } from '@/db/progress';
import { useOpenRounds, useStartRound } from '@/features/round/store';
import { useLanguage } from '@/i18n';
import { Bar, Legend, RoundBar, useCountText } from '@/ui/Bar';
import { Button } from '@/ui/Button';
import { Mixed } from '@/ui/German';
import { hueOf } from '@/ui/hue';
import { Marker } from '@/ui/Marker';
import { BackLink, Sheet, usePageTitle } from '@/ui/Page';
import { Explained } from './Explained';
import { markGerman, Study } from './Study';

type Trainer = 'vocab' | 'grammar';

/** The exercises of a vocabulary topic or a grammar rule. */
export const groupIds = (part: Trainer, group: string): string[] =>
  practiceItems(part).filter((item) => (part === 'vocab' ? item.topic === group : 'rule' in item && item.rule === group)).map((item) => item.id);

const isGroup = (part: string | undefined, group: string | undefined): part is Trainer =>
  (part === 'vocab' && (topics as readonly string[]).includes(group ?? '')) || (part === 'grammar' && (drillRules as readonly string[]).includes(group ?? ''));

/** One topic or rule: its name, its bar and the button for a round of only that, then its study material. */
function Group({ part, group, progress }: { part: Trainer; group: string; progress: Progress }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const text = useCountText();
  const open = useOpenRounds();
  const start = useStartRound(progress);
  const sheet = studyOf(part, group);
  const name = part === 'vocab' ? t(`topics.${group}` as 'topics.person') : t(`rules.${group}.name` as 'rules.modal.name');
  usePageTitle(name.replace(/<\/?de>/g, ''));

  const key = `${part}:${group}`;
  const ids = groupIds(part, group);
  const states = statesFor(ids, statesOf(progress.attempts));
  const round = open.find((other) => other.key === key);
  const size = rounds[part]!;
  const items = Math.min(size.items, ids.length);
  const hue = hueOf(part);

  return (
    <div data-hue={hue}>
      <Sheet className="grid gap-4 pb-24 wide:gap-5">
        <div><BackLink to={`/part/${part}`}>{t(`parts.${part}.name`)}</BackLink></div>
        <div className="card card-tint md:p-10">
          {sheet?.de && <p className="flex items-center gap-2 font-semibold"><Marker hue={hue} /><span lang="de">{sheet.de}</span></p>}
          <h1 className="mt-3"><Mixed text={name} /></h1>
          {sheet?.summary && <p className={`mt-3 text-muted ${markGerman}`}><Mixed text={pick(sheet.summary)} /></p>}
          {ids.length > 0 && (
            <>
              <div className="mt-7">
                {isBegun(states) && <div className="mb-3"><Bar states={states} label={text(states)} className="h-3" /></div>}
                <Legend states={states} />
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Button look="primary" onClick={() => start(key)}>
                  {t(round ? 'partPage.continue' : 'partPage.start')}<ArrowRightIcon size={18} weight="bold" aria-hidden />
                </Button>
                {round && round.total > 1 ? (
                  <span className="flex items-center"><RoundBar done={round.done} total={round.total} /></span>
                ) : (
                  <span className="text-sm text-muted">{t(part === 'vocab' ? 'partPage.words' : 'partPage.round', { count: items, minutes: Math.max(1, Math.round((size.minutes * items) / size.items)) })}</span>
                )}
              </div>
            </>
          )}
        </div>
        <Explained places={[`${part}/${group}`]} />
        <Study sheet={sheet} />
      </Sheet>
    </div>
  );
}

export function GroupPage() {
  const { part, group } = useParams();
  const progress = useProgress();
  if (!isGroup(part, group)) return <Navigate to={part ? `/part/${part}` : '/exam'} replace />;
  return progress ? <Group key={`${part}:${group}`} part={part} group={group!} progress={progress} /> : null;
}
