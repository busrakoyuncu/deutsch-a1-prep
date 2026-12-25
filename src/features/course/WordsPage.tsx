import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Word } from '@/content/course-more';
import { labelOf } from '@/core/dictionary';
import { shuffled } from '@/core/shuffle';
import { wordsStore } from '@/db/local';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { BackLink, Sheet, usePageTitle } from '@/ui/Page';
import { Group, inSets } from './exercises';
import { Match } from './Match';
import { Typed } from './Typed';
import { useWords, WordRow } from './WordCard';

const NONE: ReadonlySet<string> = new Set();
/** More words than this at once would be a long list to write. Every new round takes others. */
const ROUND = 12;
/** Practising saved words is an offer. It is not noted as an answer. */
const nothing = () => undefined;

const plainMeaning = (word: Word) => word.meaning.en.replace(/<\/?de>/g, '');

function Practice({ words, seed }: { words: Word[]; seed: string }) {
  const { t } = useTranslation();
  // Settled at the start: a word that is taken off the list stays until the next round.
  const [round] = useState(() => shuffled(words, seed).slice(0, ROUND).map((word) => ({ id: labelOf(word), word })));
  const pairs = round.filter(({ word }, i) => round.findIndex((other) => plainMeaning(other.word) === plainMeaning(word)) === i).map(({ id, word }) => ({ id, de: id, meaning: { en: plainMeaning(word) } }));
  return (
    <>
      {pairs.length > 1 && (
        <Group label={t('course.match')} task={t('course.matchTask')}>
          <div className="grid gap-6">{inSets(pairs).map((set) => <Match key={set[0]!.id} pairs={set} solvedAtFirst={NONE} seed={seed} onAnswer={nothing} />)}</div>
        </Group>
      )}
      <Group label={t('course.write')} task={t('words.writeTask')} keys>
        {round.map(({ id, word }) => <Typed key={id} item={{ id, type: 'write', answers: word.article ? [id, word.de] : [id], meaning: word.meaning }} solvedAtFirst={false} onAnswer={nothing} />)}
      </Group>
    </>
  );
}

/** The words the learner has saved: to look at, to hear, and to practise. */
export function WordsPage() {
  const { t } = useTranslation();
  const all = useWords();
  const saved = wordsStore.use();
  const [run, setRun] = useState(0);
  // A word that was just taken off stays in its row, so that it can be put back.
  const [listed, setListed] = useState(saved);
  const labels = useMemo(() => [...listed, ...saved.filter((label) => !listed.includes(label))], [listed, saved]);
  usePageTitle(t('words.title'));
  const byLabel = useMemo(() => new Map(all?.map((word) => [labelOf(word), word])), [all]);
  const words = labels.flatMap((label) => byLabel.get(label) ?? []);
  return (
    <div data-hue="topics">
      <Sheet className="pb-24">
        <BackLink to="/learn-a1">{t('course.title')}</BackLink>
        <h1 className="mt-6 md:mt-8">{t('words.title')}</h1>
        <p className="mt-2 text-muted">{t(words.length > 0 ? 'words.text' : 'words.empty')}</p>
        {all && words.length > 0 && (
          <div className="mt-8 grid grid-cols-1 gap-4">
            <Card label={t('words.list')}>
              <ul className="grid gap-1.5">{words.map((word) => <li key={labelOf(word)} className="rounded-row bg-inset py-1 pr-2 pl-4"><WordRow word={word} /></li>)}</ul>
            </Card>
            <Practice key={run} words={words} seed={`words${run}`} />
            <p><Button onClick={() => { setListed(saved); setRun(run + 1); window.scrollTo(0, 0); }}>{t('course.practiseAgain')}</Button></p>
          </div>
        )}
      </Sheet>
    </div>
  );
}
