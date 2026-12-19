import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { VocabItem } from '@/content/schema';
import type { VocabRating } from '@/core/types';
import { useLanguage } from '@/i18n';
import { Button } from '@/ui/Button';
import { German, Mixed } from '@/ui/German';
import { Listen } from '@/ui/Listen';
import { useKeys } from '@/ui/useKeys';
import { Frame } from './Frame';
import type { TrainerProps } from './types';

const ratings = [
  { rating: 1, name: 'vocab.again', points: 0 },
  { rating: 2, name: 'vocab.almost', points: 0.5 },
  { rating: 3, name: 'vocab.knew', points: 1 },
] as const;

export function VocabTrainer({ exercise, lastRating, onResult, next }: TrainerProps<VocabItem>) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  // First learn to recognise a word. Once that works, say it in German.
  const [produce] = useState(lastRating === 3);
  const [shown, setShown] = useState(false);
  const word = exercise.article ? `${exercise.article} ${exercise.de}` : exercise.de;

  const rate = (rating: VocabRating, points: number) => {
    onResult({ points, maxPoints: 1, responses: { rating, produce }, selfRated: true, rating });
    next.go();
  };
  useKeys(shown ? Object.fromEntries(ratings.map(({ rating, points }) => [String(rating), () => rate(rating, points)])) : { Enter: () => setShown(true), ' ': () => setShown(true) });

  const german = (
    <div className="flex items-center gap-2">
      <German className="text-3xl leading-tight font-semibold">{word}</German>
      <Listen text={word} />
    </div>
  );
  const meaning = <p className="text-3xl leading-tight font-semibold">{pick(exercise.meaning)}</p>;

  return (
    <Frame
      action={
        shown ? (
          <div className="flex w-full gap-2 md:w-auto">
            {ratings.map(({ rating, name, points }) => (
              <Button key={rating} onClick={() => rate(rating, points)} className="flex-auto px-2! text-center md:flex-none md:px-4!">
                <kbd aria-hidden className="key">{rating}</kbd>
                {t(name)}
              </Button>
            ))}
          </div>
        ) : (
          <Button look="primary" onClick={() => setShown(true)}>{t('vocab.show')}</Button>
        )
      }
    >
      <h2 className="text-muted">{t(produce ? 'vocab.produce' : 'vocab.recognise')}</h2>
      <div className="mt-6 md:mt-10">{produce ? meaning : german}</div>
      {produce && exercise.article && !shown && <p className="mt-3 text-muted"><Mixed text={t('vocab.withArticle')} /></p>}
      {/* Always there, so that a screen reader reads the answer when it appears. */}
      <div aria-live="polite">
        {shown && (
          <div className="reveal mt-6 rounded-card bg-surface p-5 md:p-7">
            {produce ? german : meaning}
            {exercise.plural && (
              <p className="mt-3">
                <span className="text-muted">{t('vocab.plural')}: </span>
                <German>die {exercise.plural}</German>
              </p>
            )}
            <div className="mt-6 flex items-center gap-2 text-lg">
              <German>{exercise.example}</German>
              <Listen text={exercise.example} />
            </div>
          </div>
        )}
      </div>
    </Frame>
  );
}
