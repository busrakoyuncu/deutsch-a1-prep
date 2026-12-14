import { CopyIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MessageExercise } from '@/content/schema';
import { countWords, type MessageFeedback } from '@/core/message';
import { MESSAGE_MAX, scoreMessage, type ContentLevel, type MessageRubric, type StyleLevel } from '@/core/scoring';
import { useLanguage } from '@/i18n';
import { feedback as provider } from '@/providers/feedback';
import { Button } from '@/ui/Button';
import { ExtraKeys } from '@/ui/ExtraKeys';
import { German } from '@/ui/German';
import { assistantPrompt } from './assistant-prompt';
import { Findings } from './Findings';
import { Frame } from './Frame';
import type { TrainerProps } from './types';

function LevelRow<T extends number>({ name, label, levels, value, onChange }: {
  name: string;
  label: string;
  levels: { value: T; text: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
}) {
  const { number } = useLanguage();
  return (
    <fieldset className="border-t border-line py-4">
      <legend className="float-left mb-2 w-full font-semibold">{label}</legend>
      <div className="clear-both grid gap-2 sm:grid-cols-3">
        {levels.map((level) => (
          <label key={level.value} className="flex min-h-11 items-center gap-2.5 rounded-lg border border-edge press bg-surface px-3 py-2 leading-tight hover:border-ink has-checked:border-ink has-checked:bg-accent-soft has-checked:ring-1 has-checked:ring-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus">
            <input type="radio" name={name} checked={value === level.value} onChange={() => onChange(level.value)} className="sr-only" />
            <span className="min-w-6 text-lg font-bold tabular-nums">{number(level.value)}</span>
            <span className="text-[0.95rem]">{level.text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function MessageTrainer({ exercise, draft, onDraft, onResult, next }: TrainerProps<MessageExercise>) {
  const { t } = useTranslation();
  const { pick, number, language } = useLanguage();
  const [text, setText] = useState(typeof draft === 'string' ? draft : '');
  const [found, setFound] = useState<MessageFeedback>();
  const [content, setContent] = useState<(ContentLevel | undefined)[]>([undefined, undefined, undefined]);
  const [style, setStyle] = useState<StyleLevel>();
  const [copied, setCopied] = useState<'yes' | 'failed'>();
  const words = countWords(text);

  const rubric = content.every((level) => level !== undefined) && style !== undefined ? ({ content, style } as MessageRubric) : undefined;
  const points = rubric ? scoreMessage(rubric) : undefined;

  const check = async () => {
    setFound(await provider.checkMessage(exercise, text));
    window.scrollTo(0, 0);
  };
  const save = () => {
    if (!rubric || points === undefined || !found) return;
    const missing = rubric.content.includes(0) ? ['message.point-missing'] : [];
    onResult({ points, maxPoints: MESSAGE_MAX, responses: { text, rubric }, errorTags: [...found.errorTags, ...missing], selfRated: true });
    next.go();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(assistantPrompt(exercise, text, language));
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
  };

  const task = (
    <>
      <p lang="de" className="text-lg leading-relaxed">{exercise.situation}</p>
      <p className="mt-1 text-muted">{pick(exercise.situationHelp)}</p>
      <h2 className="mt-6">{t('message.points')}</h2>
      <ul className="mt-2 grid gap-2">
        {exercise.points.map((point) => (
          <li key={point.text} className="flex gap-3">
            <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-ink" />
            <span>
              <German className="font-semibold">{point.text}</German>
              <span className="block text-muted">{pick(point.help)}</span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );

  if (!found) {
    return (
      <Frame wide extra={<ExtraKeys />} action={<Button look="primary" onClick={() => void check()} disabled={words === 0}>{t('message.check')}</Button>}>
        <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
          <div>
            {task}
            <details className="mt-6 border-t border-line pt-3">
              <summary className="min-h-11 py-2 font-semibold">{t('message.phrases')}</summary>
              <ul className="grid gap-3 pb-2">
                {exercise.phrases.map((phrase) => (
                  <li key={phrase.de}><German>{phrase.de}</German><span className="block text-muted">{pick(phrase.meaning)}</span></li>
                ))}
              </ul>
            </details>
          </div>
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-4">
              <label htmlFor="message" className="text-[1.1875rem] font-bold">{t('message.label')}</label>
              <span className="text-muted tabular-nums">{t('message.words', { count: words })} · {t('message.goal')}</span>
            </div>
            <textarea
              id="message"
              lang="de"
              rows={11}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                onDraft(event.target.value);
              }}
              autoCorrect="off"
              spellCheck={false}
              className="block w-full resize-y rounded-lg border border-edge bg-surface p-4 text-lg leading-relaxed"
            />
          </div>
        </div>
      </Frame>
    );
  }

  const levels: { value: ContentLevel; text: string }[] = [
    { value: 3, text: t('message.full') },
    { value: 1.5, text: t('message.half') },
    { value: 0, text: t('message.none') },
  ];
  const styleLevels: { value: StyleLevel; text: string }[] = [
    { value: 1, text: t('message.styleFull') },
    { value: 0.5, text: t('message.styleHalf') },
    { value: 0, text: t('message.styleNone') },
  ];

  return (
    <Frame
      wide
      verdict={points === undefined ? { tone: 'info', text: t('message.scoreFirst') } : { tone: 'info', text: t('common.pointsOf', { points: number(points), max: MESSAGE_MAX }) }}
      extra={<Button onClick={() => setFound(undefined)}>{t('message.edit')}</Button>}
      action={<Button look="primary" onClick={save} disabled={!rubric}>{t('message.saveScore')}</Button>}
    >
      <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-12">
        <div>
          <h2>{t('message.label')}</h2>
          <p lang="de" className="paper mt-2 rounded-lg p-4 leading-relaxed whitespace-pre-line">{text.trim()}</p>
          <h2 className="mt-8 mb-3">{t('message.findings')}</h2>
          <Findings exercise={exercise} feedback={found} />
          <p className="mt-4 text-muted">{t('message.limits')}</p>
          <div className="mt-6 border-t border-line pt-5">
            <Button onClick={() => void copy()}><CopyIcon size={20} aria-hidden />{t('message.copy')}</Button>
            <p aria-live="polite" className="mt-2 text-muted">{copied === 'yes' ? t('message.copied') : copied === 'failed' ? t('message.copyFailed') : t('message.copyHelp')}</p>
          </div>
        </div>
        <div>
          <h2>{t('message.samples')}</h2>
          <div className="mt-2 grid gap-5">
            {exercise.samples.map((sample) => (
              <figure key={sample.text}>
                <figcaption className="mb-1.5"><strong className="tabular-nums">{t('common.pointsOf', { points: number(sample.points), max: MESSAGE_MAX })}.</strong> {pick(sample.note)}</figcaption>
                <p lang="de" className="paper rounded-lg p-4 leading-relaxed whitespace-pre-line">{sample.text}</p>
              </figure>
            ))}
          </div>
          <h2 className="mt-8">{t('message.score')}</h2>
          <p className="mt-1 mb-4 text-muted">{t('message.scoreHelp')}</p>
          {exercise.points.map((point, i) => (
            <LevelRow key={point.text} name={`point-${i}`} label={point.text} levels={levels} value={content[i]} onChange={(value) => setContent(content.map((old, j) => (j === i ? value : old)))} />
          ))}
          <LevelRow name="style" label={t('message.style')} levels={styleLevels} value={style} onChange={setStyle} />
        </div>
      </div>
    </Frame>
  );
}
