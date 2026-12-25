import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { CaretRightIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import { course } from '@/content/course';
import { findTexts, findWords } from '@/core/dictionary';
import { useLanguage } from '@/i18n';
import { Card } from '@/ui/Card';
import { German, Mixed } from '@/ui/German';
import { useWords, WordRow } from './WordCard';

const TOPICS = 8;
const WORDS = 8;

/** Every topic with its texts, the ones that say most about it first. */
const index = course.map((topic) => ({
  item: topic,
  texts: [topic.title.en, topic.de, ...topic.sections.map(({ title }) => title.en), topic.summary.en, ...topic.sections.flatMap(({ text, lines = [] }) => [text?.en ?? '', ...lines.flatMap(({ de, meaning }) => [de, meaning.en])]), ...topic.match.flatMap(({ de, meaning }) => [de, meaning.en])],
}));

/** What was found for a search: the topics that explain it, and the words. */
export function Results({ query }: { query: string }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const list = useWords();
  const topics = useMemo(() => findTexts(index, query).slice(0, TOPICS), [query]);
  const words = useMemo(() => findWords(list ?? [], query).slice(0, WORDS), [list, query]);
  if (topics.length + words.length === 0) return <p className="card" role="status">{t('search.nothing')}</p>;
  return (
    <div className="grid gap-4 wide:grid-cols-2 wide:items-start wide:gap-5">
      {topics.length > 0 && (
        <Card label={t('search.topics')} hue="topics" tint>
          <ul className="grid gap-1.5">
            {topics.map((topic) => {
              const [section] = findTexts(topic.sections.map((one) => ({ item: one, texts: [one.title.en, one.text?.en ?? '', ...(one.lines ?? []).flatMap(({ de, meaning }) => [de, meaning.en])] })), query);
              return (
                <li key={topic.id}>
                  <Link to={`/learn-a1/${topic.id}`} className="row no-underline">
                    <span className="min-w-0 flex-1"><span className="block leading-snug font-semibold">{pick(topic.title)}</span><span className="block text-sm text-muted">{section ? <Mixed text={pick(section.title)} /> : <German>{topic.de}</German>}</span></span>
                    <CaretRightIcon size={16} weight="bold" className="shrink-0 text-muted" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      {words.length > 0 && (
        <Card label={t('search.words')}>
          <ul className="grid gap-1.5">{words.map((word) => <li key={`${word.article ?? ''}${word.de}`} className="rounded-row bg-inset py-1 pr-2 pl-4"><WordRow word={word} /></li>)}</ul>
        </Card>
      )}
    </div>
  );
}
