import { CopyIcon } from '@phosphor-icons/react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MessageExercise } from '@/content/schema';
import { countWords, type MessageFeedback } from '@/core/message';
import { MESSAGE_MAX, scoreMessage, type ContentLevel, type MessageRubric, type StyleLevel } from '@/core/scoring';
import { useLanguage } from '@/i18n';
import { feedback as provider } from '@/providers/feedback';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ExtraKeys } from '@/ui/ExtraKeys';
import { takeCursor } from '@/ui/focus';
import { German } from '@/ui/German';
import { assistantPrompt } from './assistant-prompt';
import { Findings } from './Findings';
import { Frame } from './Frame';
import type { TrainerProps } from './types';

/** One row of the marking scheme: its three levels side by side, like a scale. The chosen one is in ink. */
function LevelRow<T extends number>({ name, label, lang, levels, value, onChange }: {
  name: string;
  label: string;
  lang?: string;
  levels: { value: T; text: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
}) {
  const { number } = useLanguage();
  return (
    <fieldset className="mt-5">
      <legend lang={lang} className="float-left mb-2 w-full leading-snug font-semibold">{label}</legend>
      <div className="clear-both grid grid-cols-3 gap-2">
        {levels.map((level) => (
          <label key={level.value} className="flex option min-h-12 flex-col gap-x-2.5 gap-y-0.5 px-[calc(0.75rem-var(--edge))] leading-tight has-checked:bg-ink has-checked:text-paper md:flex-row md:items-center md:px-[calc(1rem-var(--edge))]">
            <input type="radio" name={name} checked={value === level.value} onChange={() => onChange(level.value)} className="sr-only" />
            <span className="font-display text-lg font-semibold whitespace-nowrap tabular-nums md:min-w-6">{number(level.value)}</span>
            <span className="text-sm">{level.text}</span>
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
  /** True once a checked text was opened again: then the cursor goes straight back into it. */
  const [reopened, setReopened] = useState(false);
  const phrases = useId();
  const words = countWords(text);

  const rubric = content.every((level) => level !== undefined) && style !== undefined ? ({ content, style } as MessageRubric) : undefined;
  const points = rubric ? scoreMessage(rubric) : undefined;

  const check = async () => {
    setFound(await provider.checkMessage(exercise, text));
    setCopied(undefined);
    window.scrollTo(0, 0);
  };
  const edit = () => {
    setFound(undefined);
    setReopened(true);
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

  // Writing and looking at the result are two screens. Each has its own key, so each takes the focus when it appears
  // and the pressed "Check" never turns into "Save points" under the finger.
  if (!found) {
    return (
      <Frame key="write" wide extra={<ExtraKeys />} action={<Button look="primary" onClick={() => void check()} disabled={words === 0}>{t('common.check')}</Button>}>
        <div className="grid items-start gap-8 desk:grid-cols-2 desk:gap-12">
          <div>
            {task}
            {/* Open, not behind a click: this is practice, and these are the sentences to learn. */}
            <section aria-labelledby={phrases} className="mt-8 rounded-row bg-surface p-4">
              <h2 id={phrases} className="label">{t('message.phrases')}</h2>
              <ul className="mt-2 grid gap-3">
                {exercise.phrases.map((phrase) => (
                  <li key={phrase.de}><German className="font-semibold">{phrase.de}</German><span className="block text-muted">{pick(phrase.meaning)}</span></li>
                ))}
              </ul>
            </section>
          </div>
          <div>
            {/* Neither side breaks inside itself: where both do not fit, the count goes under the label as a whole. */}
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <label htmlFor="message" className="text-xl leading-tight font-semibold whitespace-nowrap">{t('message.label')}</label>
              <span className="text-sm whitespace-nowrap text-muted tabular-nums">{t('message.words', { count: words })} · {t('message.goal')}</span>
            </div>
            <textarea
              id="message"
              ref={reopened ? takeCursor : undefined}
              lang="de"
              rows={11}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                onDraft(event.target.value);
              }}
              autoCorrect="off"
              spellCheck={false}
              className="field block w-full resize-y p-4 text-lg leading-relaxed"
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
      key="review"
      wide
      verdict={points === undefined ? { tone: 'info', text: t('message.scoreFirst') } : { tone: 'info', text: t('common.pointsOf', { points: number(points), max: MESSAGE_MAX }) }}
      extra={<Button onClick={edit}>{t('message.edit')}</Button>}
      action={<Button look="primary" onClick={save} disabled={!rubric}>{t('message.saveScore')}</Button>}
    >
      {/* Reading order: the text, what was found in it, the points, and the samples to compare with. From the desktop width on, two columns. */}
      <div className="grid items-start gap-4 wide:gap-5 desk:grid-cols-2">
        <div className="grid gap-4 wide:gap-5">
          <Card label={t('message.label')}>
            <p lang="de" className="paper p-4 leading-relaxed whitespace-pre-line">{text.trim()}</p>
          </Card>
          <Card label={t('message.findings')}>
            <Findings exercise={exercise} feedback={found} />
            <p className="mt-5 text-sm text-muted">{t('message.limits')}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <button type="button" onClick={() => void copy()} className="chip"><CopyIcon size={18} aria-hidden />{t('message.copy')}</button>
              <span aria-live="polite" className="text-sm text-muted">{copied === 'yes' ? t('message.copied') : copied === 'failed' ? t('message.copyFailed') : ''}</span>
            </div>
          </Card>
        </div>
        <div className="grid gap-4 wide:gap-5">
          <Card label={t('message.score')}>
            <p className="text-muted">{t('message.scoreHelp')}</p>
            {exercise.points.map((point, i) => (
              <LevelRow key={point.text} name={`point-${i}`} label={point.text} lang="de" levels={levels} value={content[i]} onChange={(value) => setContent(content.map((old, j) => (j === i ? value : old)))} />
            ))}
            <LevelRow name="style" label={t('message.style')} levels={styleLevels} value={style} onChange={setStyle} />
          </Card>
          <Card label={t('message.samples')}>
            <div className="grid gap-5">
              {[...exercise.samples].sort((a, b) => b.points - a.points).map((sample) => (
                <figure key={sample.text}>
                  <figcaption className="mb-1.5"><strong className="tabular-nums">{t('common.pointsOf', { points: number(sample.points), max: MESSAGE_MAX })}.</strong> {pick(sample.note)}</figcaption>
                  <p lang="de" className="paper p-4 leading-relaxed whitespace-pre-line">{sample.text}</p>
                </figure>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </Frame>
  );
}
