import { CheckIcon } from '@phosphor-icons/react';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CoursePair } from '@/content/course-schema';
import { shuffled } from '@/core/shuffle';
import { useLanguage } from '@/i18n';
import { de, German, Mixed } from '@/ui/German';
import { Listen } from '@/ui/Listen';
import { Note } from '@/ui/Note';
import { Words } from '@/ui/Words';
import type { Answered } from './types';

const tile = 'option flex min-h-12 w-full items-center text-left leading-snug';

/** German on one side, English on the other. Two taps make a pair, and every pair is checked at once. */
export function Match({ pairs, solvedAtFirst, seed, onAnswer }: { pairs: CoursePair[]; solvedAtFirst: ReadonlySet<string>; seed: string; onAnswer: Answered }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const [solved, setSolved] = useState(() => pairs.filter(({ id }) => solvedAtFirst.has(id)).map(({ id }) => id));
  const [chosen, setChosen] = useState<{ side: 'de' | 'en'; id: string }>();
  const [wrong, setWrong] = useState<{ de: string; en: string }>();
  const box = useRef<HTMLDivElement>(null);
  const german = useMemo(() => shuffled(pairs, `${seed}de`), [pairs, seed]);
  const english = useMemo(() => shuffled(pairs, `${seed}en`), [pairs, seed]);
  const open = ({ id }: CoursePair) => !solved.includes(id);

  const choose = (side: 'de' | 'en', id: string) => {
    if (!chosen || chosen.side === side) {
      setChosen(chosen?.id === id && chosen.side === side ? undefined : { side, id });
      return setWrong(undefined);
    }
    const word = pairs.find((pair) => pair.id === (side === 'de' ? id : chosen.id))!;
    const meaning = pairs.find((pair) => pair.id === (side === 'en' ? id : chosen.id))!;
    const right = word.id === meaning.id;
    setChosen(undefined);
    setWrong(right ? undefined : { de: word.de, en: pick(meaning.meaning) });
    onAnswer(word.id, right, pick(meaning.meaning));
    if (!right) return;
    setSolved((ids) => [...ids, word.id]);
    // The tile that had the focus is gone now, so the next one takes it.
    requestAnimationFrame(() => (box.current?.querySelector<HTMLElement>('button[data-tile]') ?? box.current)?.focus({ preventScroll: true }));
  };
  const side = (items: CoursePair[], which: 'de' | 'en') => (
    <ul className="grid content-start gap-1.5">
      {items.filter(open).map((item) => (
        <li key={item.id}>
          <button type="button" data-tile aria-pressed={chosen?.side === which && chosen.id === item.id} onClick={() => choose(which, item.id)} className={tile}>
            {which === 'de' ? <German className="font-semibold">{item.de}</German> : <span>{pick(item.meaning)}</span>}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div ref={box} tabIndex={-1} className="grid gap-3">
      {solved.length > 0 && (
        <ul className="grid gap-1.5">
          {solved.map((id) => {
            const pair = pairs.find((one) => one.id === id)!;
            return (
              <li key={id} className="flex min-h-12 items-center gap-3 rounded-row bg-inset py-0.5 pr-1 pl-4">
                <CheckIcon size={16} weight="bold" className="shrink-0 text-good" aria-label={t('common.right')} />
                <span className="grid min-w-0 flex-1 grid-cols-2 items-center gap-3 py-2 leading-snug"><German className="font-semibold"><Words text={pair.de} /></German><span className="text-muted">{pick(pair.meaning)}</span></span>
                <Listen text={pair.de} />
              </li>
            );
          })}
        </ul>
      )}
      {solved.length < pairs.length && <div className="grid grid-cols-2 gap-1.5 md:gap-3">{side(german, 'de')}{side(english, 'en')}</div>}
      <div aria-live="polite">{wrong && <Note tone="wrong" boxed><Mixed text={t('course.noPair', { word: de(wrong.de), meaning: wrong.en })} /></Note>}</div>
    </div>
  );
}
