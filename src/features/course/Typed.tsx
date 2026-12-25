import { useEffect, useId, useRef, useState, type FormEvent, type FocusEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { FillItem, HearItem, WriteItem } from '@/content/course-schema';
import { checkWriting, filled, gapStarts, hasWords, type Writing } from '@/core/writing';
import { useLanguage } from '@/i18n';
import { useCanSpeak } from '@/providers/speech';
import { Button } from '@/ui/Button';
import { de, German, Mixed } from '@/ui/German';
import { Listen } from '@/ui/Listen';
import { Note } from '@/ui/Note';
import { Solved } from './Solved';
import type { Answered } from './types';

/** A right answer is seen on its own after this pause, in milliseconds. A wrong one only when the field is left or handed in, so nobody is corrected in the middle of a word. */
const PAUSE = 900;
/** Leaving a field checks it a moment later, so that nothing moves under a finger that is about to press something. */
const AFTER_LEAVING = 250;

/** A missing word, a sentence that is heard, or a sentence in German: one field, checked at once, and open until it is right. */
export function Typed({ item, solvedAtFirst, onAnswer }: { item: FillItem | HearItem | WriteItem; solvedAtFirst: boolean; onAnswer: Answered }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const canSpeak = useCanSpeak();
  const id = useId();
  const [value, setValue] = useState('');
  const [solved, setSolved] = useState<Writing | undefined>(() => (solvedAtFirst ? { right: true, verdict: 'right', answer: item.answers[0]! } : undefined));
  const [wrong, setWrong] = useState<Writing>();
  const [shown, setShown] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const judged = useRef('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const meaning = pick(item.meaning);
  const why = 'why' in item && item.why ? pick(item.why) : undefined;
  const whole = (answer: string) => (item.type === 'fill' ? filled(item.text, answer) : answer);

  const judge = (text: string, { onlyRight = false, moveOn = false } = {}) => {
    clearTimeout(timer.current);
    if (solved || !hasWords(text) || judged.current === text) return;
    const result = checkWriting(item.answers, text, item.type !== 'fill' || gapStarts(item.text));
    if (!result.right && onlyRight) return;
    judged.current = text;
    onAnswer(item.id, result.right, text);
    if (!result.right) return setWrong(result);
    // The next open field of this group, found before this one goes.
    const fields = [...(box.current?.closest('section')?.querySelectorAll<HTMLInputElement>('input[data-answer]') ?? [])];
    const own = fields.findIndex((field) => box.current?.contains(field));
    setSolved(result);
    if (moveOn) requestAnimationFrame(() => (fields[own + 1] ?? box.current)?.focus());
  };
  const change = (text: string) => {
    setValue(text);
    setShown(false);
    if (judged.current !== text) {
      setWrong(undefined);
      // The same wrong word typed once more is a new answer.
      judged.current = '';
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => judge(text, { onlyRight: true, moveOn: true }), PAUSE);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    judge(value, { moveOn: true });
  };
  const leave = ({ relatedTarget }: FocusEvent) => {
    // The extra letters and the button of this field belong to it.
    if (item.type !== 'fill' || !document.hasFocus() || relatedTarget?.closest('[data-keys]') || box.current?.contains(relatedTarget)) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => judge(value), AFTER_LEAVING);
  };

  if (solved) {
    const line = whole(solved.answer);
    return (
      <div ref={box} tabIndex={-1} className="rounded-row bg-inset py-3 pr-2 pl-4">
        <Solved line={line} passages={item.type === 'fill' ? [solved.answer] : []} meaning={meaning} why={why} note={solved.verdict === 'capitals' ? t('course.capitals') : solved.verdict === 'keyboard' ? t('course.keyboard') : undefined} />
      </div>
    );
  }

  const [before, after] = item.type === 'fill' ? item.text.split('…') : ['', ''];
  // Without a German voice there is nothing to hear. Then the sentence is read, and it goes as soon as typing starts.
  const readFirst = item.type === 'hear' && !canSpeak && value === '';
  const longest = Math.max(...item.answers.map((answer) => answer.length));
  const field = (
    <input
      id={id}
      data-answer
      type="text"
      lang="de"
      value={value}
      onChange={(event) => change(event.target.value)}
      onBlur={leave}
      aria-label={t(`course.field.${item.type}`)}
      aria-describedby={`${id}-task`}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      enterKeyHint="done"
      className={`field text-lg ${item.type === 'fill' ? 'mx-1 max-w-[calc(100%-0.5rem)] px-2.5 text-center' : 'w-full min-w-0'}`}
      style={item.type === 'fill' ? { width: `${Math.max(longest, 5) + 3}ch` } : undefined}
    />
  );

  return (
    <div ref={box} tabIndex={-1} className="rounded-row bg-inset px-4 py-3">
      <form onSubmit={submit} className="grid grid-cols-1 gap-2">
        <div id={`${id}-task`} className="flex items-center gap-2">
          {item.type === 'hear' ? <><Listen text={item.answers[0]!} />{readFirst ? <German className="text-lg font-semibold">{item.answers[0]}</German> : <span className="text-muted">{t(canSpeak ? 'course.hearIt' : 'course.fromMemory')}</span>}</> : <span className={item.type === 'write' ? 'text-lg font-semibold' : 'text-aside text-muted'}><Mixed text={meaning} /></span>}
          {item.type === 'fill' && item.cue && <span className="rounded-full bg-wash px-2.5 py-0.5 text-sm"><German>{item.cue}</German></span>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {item.type === 'fill' ? <p lang="de" className="min-w-0 flex-1 basis-56 text-lg leading-[2.6]">{before}{field}{after}</p> : <div className="min-w-0 flex-1 basis-56">{field}</div>}
          <Button type="submit" className="ml-auto h-11! px-5!" disabled={!hasWords(value)}>{t('common.check')}</Button>
        </div>
      </form>
      <div aria-live="polite">
        {wrong && !shown && (
          <div className="mt-3 grid justify-items-start gap-2">
            <Note tone="wrong"><Mixed text={t(`course.wrong.${wrong.verdict === 'polite' || wrong.verdict === 'umlaut' || wrong.verdict === 'spelling' || wrong.verdict === 'order' || wrong.verdict === 'missing' || wrong.verdict === 'extra' || wrong.verdict === 'word' ? wrong.verdict : 'several'}`, { word: de(wrong.word ?? '') })} />{why && <span className="mt-1 block text-muted"><Mixed text={why} /></span>}</Note>
            <button type="button" className="chip" onClick={() => { setShown(true); setValue(''); judged.current = ''; box.current?.querySelector('input')?.focus(); }}>{t('course.showAnswer')}</button>
          </div>
        )}
        {shown && <div className="mt-3"><Note tone="info"><span className="text-lg font-semibold"><German>{whole(item.answers[0]!)}</German></span><span className="block text-sm text-muted">{t('course.nowYou')}</span></Note></div>}
      </div>
    </div>
  );
}
