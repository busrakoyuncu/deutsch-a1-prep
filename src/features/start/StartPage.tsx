import { ArrowRightIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useBlueprint } from '@/content/exam';
import { drillRules, topics, type ExamPart } from '@/content/schema';
import { estimateScore, weakSpots } from '@/core/mastery';
import { levelCheck, rounds } from '@/core/suggest';
import { useProgress, type Progress } from '@/db/progress';
import { useOpenRounds, useStartRound, type OpenRound } from '@/features/session/store';
import { Button } from '@/ui/Button';
import { Line, NextStep, Opening } from '@/ui/Opening';
import { wide } from '@/ui/Page';
import { useRange } from '@/ui/useRange';
import { ExamMap } from './ExamMap';
import { useRoundProgress } from './useRoundProgress';
import { useSuggestion } from './useSuggestion';

const arrow = <ArrowRightIcon size={18} weight="bold" aria-hidden />;
const partFor = (tag: string): ExamPart => (tag.startsWith('form.') ? 'S1' : tag.startsWith('order.') ? 'grammar' : 'S2');

/** The round left last, or else the part where the most points can be won. */
function Next({ progress, open, onStart }: { progress: Progress; open: OpenRound | undefined; onStart: (key: string) => void }) {
  const { t } = useTranslation();
  const suggestion = useSuggestion(progress);
  const progressOf = useRoundProgress();
  if (open) {
    return (
      <NextStep title={open.check ? t('check.title') : t(`parts.${open.part}.name`)} text={progressOf(open)}>
        <Button look="primary" onClick={() => onStart(open.key)}>{t('start.continue')}{arrow}</Button>
      </NextStep>
    );
  }
  if (!suggestion) return null;
  const { part, minutes } = suggestion;
  const text = part === 'grammar' || part === 'vocab' ? t(`start.support.${part}`) : t(progress.attempts.length === 0 ? 'start.first' : 'start.most');
  return (
    <NextStep title={t(`parts.${part}.name`)} text={text}>
      <Button look="primary" onClick={() => onStart(part)}>{t('start.begin', { count: minutes })}<span className="hidden lg:inline">{arrow}</span></Button>
    </NextStep>
  );
}

function Chips({ title, text, items, open, onStart }: { title: string; text: string; items: { key: string; label: string }[]; open: OpenRound[]; onStart: (key: string) => void }) {
  const progressOf = useRoundProgress();
  return (
    <section>
      <h2>{title}</h2>
      <p className="text-muted">{text}</p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {items.map(({ key, label }, i) => {
          const round = open.find((one) => one.key === key);
          return (
            <li key={key}>
              <button type="button" onClick={() => onStart(key)} className={`inline-flex min-h-11 items-center gap-2 press rounded-lg bg-line/60 px-3.5 text-left hover:bg-line ${i === 0 ? 'font-semibold' : ''}`}>
                {label}{round && <span className="text-[0.95rem] font-normal tabular-nums">{progressOf(round)}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const Row = ({ title, text, children }: { title: string; text: string; children?: ReactNode }) => (
  <section className="flex flex-wrap items-start justify-between gap-4 border-t border-line pt-6">
    <div className="max-w-[28rem]"><h2>{title}</h2><p className="text-muted">{text}</p></div>
    {children}
  </section>
);

function Exam({ progress }: { progress: Progress }) {
  const { t, i18n } = useTranslation();
  const blueprint = useBlueprint();
  const range = useRange();
  const progressOf = useRoundProgress();
  const open = useOpenRounds();
  const start = useStartRound(progress);
  const estimate = estimateScore(blueprint, progress.attempts);
  const weak = weakSpots(progress.attempts).filter(({ tag }) => i18n.exists(`tags.${tag}`));
  // Both providers require the same 36 raw points. At Goethe they are reported as 60 of 100.
  const pass = blueprint.conversion ? Math.ceil(blueprint.pass / blueprint.conversion.factor - 0.5) : blueprint.pass;
  const { low, high, outOf, total } = estimate;
  const check = open.find(({ key }) => key === 'check');
  const examMinutes = blueprint.blocks.reduce((sum, { minutes }) => sum + minutes, 0);

  return (
    <>
      <Opening
        page={t('nav.exam')}
        title={t('start.title', { total, pass })}
        lead={outOf > 0 ? <Trans i18nKey="start.standing" values={{ range: range(low, high), outOf }} components={[<strong key="range" className="tabular-nums" />]} /> : t('start.empty')}
        line={<Line low={low} high={high} total={total} mark={{ at: pass, label: t('start.passMark', { pass }) }} />}
        next={<Next progress={progress} open={open[0]} onStart={start} />}
      />
      <div className={`${wide} pt-7 pb-20`}>
        <ExamMap estimate={estimate} open={open} onStart={start} />

        {weak.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-2">{t('start.weak')}</h2>
            <ul className="divide-y divide-line border-y border-line">
              {weak.map(({ tag, count }) => (
                <li key={tag} className="flex items-center justify-between gap-4 py-2">
                  <span>{i18n.t(`tags.${tag}` as 'tags.form.empty')} <span className="whitespace-nowrap text-muted">· {t('start.times', { count })}</span></span>
                  <Button onClick={() => start(partFor(tag))} aria-label={`${t('start.practise')}: ${t(`parts.${partFor(tag)}.name`)}`}>{t('start.practise')}</Button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-12 grid gap-x-12 gap-y-10 lg:grid-cols-2">
          <Chips
            title={t('parts.vocab.name')}
            text={t('start.words', { count: rounds.vocab?.minutes })}
            items={[{ key: 'vocab', label: t('start.usefulWords') }, ...topics.map((topic) => ({ key: `vocab:${topic}`, label: t(`topics.${topic}`) }))]}
            open={open}
            onStart={start}
          />
          <Chips
            title={t('parts.grammar.name')}
            text={t('start.rules', { count: rounds.grammar?.minutes })}
            items={[{ key: 'grammar', label: t('start.mixed') }, ...drillRules.map((rule) => ({ key: `grammar:${rule}`, label: t(`rules.${rule}.name`) }))]}
            open={open}
            onStart={start}
          />
          <Row title={t('check.title')} text={t('check.text', { items: levelCheck.steps.reduce((sum, { items }) => sum + items, 0), count: levelCheck.minutes })}>
            <Button onClick={() => start('check')}>{check ? t('start.status.open', { progress: progressOf(check) }) : t('check.start')}</Button>
          </Row>
          <Row title={t('start.mock')} text={t('start.mockText', { count: examMinutes })} />
        </div>
      </div>
    </>
  );
}

export function StartPage() {
  const progress = useProgress();
  return progress ? <Exam progress={progress} /> : null;
}
