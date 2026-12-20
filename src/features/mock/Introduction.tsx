import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MockExam } from '@/content/schema';
import { introductionCard, introductionSentences } from '@/core/introduction';
import { INTRODUCTION_MAX } from '@/core/mock';
import { speakLevels } from '@/core/speaking';
import { settingsStore } from '@/db/local';
import type { Result } from '@/db/progress';
import { IntroductionSentences } from '@/features/part/IntroductionForm';
import { Frame } from '@/features/trainers/Frame';
import { LevelRow } from '@/features/trainers/LevelRow';
import { useLanguage } from '@/i18n';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { German } from '@/ui/German';
import { Listen } from '@/ui/Listen';
import { useKeys } from '@/ui/useKeys';

/**
 * Speaking part 1 in a mock exam: the card with its seven words, and what the examiner asks afterwards.
 * It is said aloud to nobody, so the learner gives the points, next to the sentences they wrote for themselves.
 */
export function Introduction({ mock, onResult, next }: { mock: MockExam; onResult: (result: Result) => void; next: { label: string; go: () => void } }) {
  const { t } = useTranslation();
  const { pick, number } = useLanguage();
  const { introduction } = settingsStore.use();
  const [rating, setRating] = useState(false);
  const [level, setLevel] = useState<number>();

  const finish = () => {
    if (level === undefined) return;
    onResult({ points: level, maxPoints: INTRODUCTION_MAX, responses: null, errorTags: [], selfRated: true });
    next.go();
  };
  useKeys({ Enter: () => (rating ? finish() : setRating(true)) });

  if (!rating) {
    return (
      <Frame key="say" action={<Button look="primary" onClick={() => setRating(true)}>{t('mock.intro.done')}</Button>}>
        <h2>{t('mock.intro.task')}</h2>
        <div className="mt-4 grid gap-4 wide:gap-5">
          <div className="card flex justify-center">
            <ul lang="de" className="paper grid w-full max-w-72 gap-1 px-6 py-6 text-center text-xl font-semibold">
              {introductionCard.map((word) => <li key={word}>{word}</li>)}
            </ul>
          </div>
          <Card label={t('mock.intro.then')}>
            <ul className="grid gap-3">
              {[mock.introduction.spell, mock.introduction.number].map((line) => (
                <li key={line.de} className="flex items-start gap-1">
                  <span className="min-w-0 flex-1 pt-1.5">
                    <German className="text-lg leading-snug font-semibold">{line.de}</German>
                    <span className="mt-0.5 block text-muted">{pick(line.meaning)}</span>
                  </span>
                  <Listen text={line.de} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </Frame>
    );
  }

  const [full, half, none] = speakLevels(INTRODUCTION_MAX);
  const levels = [{ value: full, text: t('speaking.full') }, { value: half, text: t('speaking.half') }, { value: none, text: t('speaking.none') }];
  return (
    <Frame
      key="rate"
      verdict={{ tone: 'info', text: level === undefined ? t('speaking.rateFirst') : t('common.pointsOf', { points: number(level), max: INTRODUCTION_MAX }) }}
      action={<Button look="primary" onClick={finish} disabled={level === undefined}>{next.label}</Button>}
    >
      <div className="grid gap-4 wide:gap-5">
        {/* The sentences written on the page of this part, to compare with what was just said. */}
        {introductionSentences(introduction).length > 0 && <IntroductionSentences />}
        <Card label={t('speaking.points')}>
          <LevelRow name="introduction" label={t('mock.intro.rate')} levels={levels} value={level} onChange={setLevel} />
          <p className="mt-5 text-sm text-muted">{t('mock.intro.limits')}</p>
        </Card>
      </div>
    </Frame>
  );
}
