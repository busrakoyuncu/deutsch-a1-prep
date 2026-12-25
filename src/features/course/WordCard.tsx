import { BookmarkSimpleIcon, XIcon } from '@phosphor-icons/react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import type { Word } from '@/content/course-more';
import { loadWords } from '@/content/words';
import { dictionaryOf, labelOf, lookUp } from '@/core/dictionary';
import { wordsStore } from '@/db/local';
import { useLanguage } from '@/i18n';
import { German, Mixed } from '@/ui/German';
import { Listen } from '@/ui/Listen';
import { LookUp } from '@/ui/Words';

/** `undefined` until the list has arrived. */
export function useWords(): Word[] | undefined {
  const [words, setWords] = useState<Word[]>();
  useEffect(() => {
    let here = true;
    loadWords().then((list) => here && setWords(list), () => undefined);
    return () => { here = false; };
  }, []);
  return words;
}

/** A word with its article, plural and meaning, to hear and to save. */
export function WordRow({ word }: { word: Word }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const label = labelOf(word);
  const saved = wordsStore.use().includes(label);
  const toggle = () => wordsStore.update((all) => (all.includes(label) ? all.filter((one) => one !== label) : [...all, label]));
  return (
    <div className="flex items-center gap-1">
      <div className="min-w-0 flex-1 py-1">
        <p className="leading-snug"><German className="text-lg font-semibold">{label}</German>{word.plural && word.plural !== word.de && <span className="text-sm text-muted"> {t('words.plural')} <German>{word.plural}</German></span>}</p>
        <p className="text-muted"><Mixed text={pick(word.meaning)} /></p>
      </div>
      <Listen text={label} />
      <button type="button" onClick={toggle} aria-pressed={saved} aria-label={t('words.save', { word: label })} title={t(saved ? 'words.saved' : 'words.saveIt')} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full press text-ink hover:bg-track">
        <BookmarkSimpleIcon size={22} weight={saved ? 'fill' : 'regular'} />
      </button>
    </div>
  );
}

/** Lets every German text inside be tapped, and shows the word at the lower edge of the screen. */
export function WithWords({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const words = useWords();
  const dictionary = useMemo(() => words && dictionaryOf(words), [words]);
  const [open, setOpen] = useState<{ text: string; found: Word[]; on: string }>();
  const show = useMemo(() => dictionary && ((text: string, starts: boolean) => {
    const found = lookUp(dictionary, text, starts);
    setOpen(found.length > 0 ? { text, found, on: pathname } : undefined);
  }), [dictionary, pathname]);
  const shown = open?.on === pathname ? open : undefined;
  useEffect(() => {
    if (!shown) return;
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(undefined);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [shown]);

  return (
    <LookUp value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-2 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-[34rem] md:bottom-5">
        {shown && (
          <section aria-label={t('words.card')} className="pointer-events-auto flex items-start gap-1 inverse rounded-[1.75rem] py-3 pr-3 pl-5">
            <div className="grid min-w-0 flex-1 gap-1">{shown.found.map((word) => <WordRow key={labelOf(word)} word={word} />)}</div>
            <button type="button" onClick={() => setOpen(undefined)} aria-label={t('words.close')} className="mt-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full press text-ink hover:bg-track"><XIcon size={20} /></button>
          </section>
        )}
      </div>
    </LookUp>
  );
}
