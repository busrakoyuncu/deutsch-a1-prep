import { PauseIcon, PlayIcon, SpeakerHighIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { recordingOf } from '@/content/audio';
import { useBlueprint } from '@/content/exam';
import type { AudioChoice, AudioTrueFalse, Listening } from '@/content/schema';
import { playsOf } from '@/core/scoring';
import { useLanguage } from '@/i18n';
import { useRecording, type Recording } from '@/providers/recording';
import { Button } from '@/ui/Button';
import { German, Highlighted } from '@/ui/German';
import { Note } from '@/ui/Note';
import { Picture } from '@/ui/Picture';
import { useKeys } from '@/ui/useKeys';
import { ChoiceTask } from './ChoiceTask';
import { useTrueFalse } from './simple';
import type { TrainerProps } from './types';

interface Draft {
  plays: number;
  choice: string | null;
}

const isDraft = (draft: unknown): draft is Draft => typeof draft === 'object' && draft !== null && 'plays' in draft;

/** Before the answer: as often as in the exam and without a pause. Afterwards: as often as you like. */
function Player({ recording, plays, allowed, checked }: { recording: Recording; plays: number; allowed: number; checked: boolean }) {
  const { t } = useTranslation();
  const { state, position, slow, play, pause, setSlow } = recording;
  const playing = state === 'playing';
  // A phone call or pulled-out headphones can pause it. Going on does not count as another play.
  const paused = state === 'paused';
  const locked = !checked && (playing || (plays >= allowed && !paused));
  const act = checked && playing ? pause : play;
  useKeys({ p: () => !locked && act() });

  const label = checked ? t(playing ? 'listening.pause' : 'listening.again') : t(playing ? 'listening.playing' : paused ? 'start.continue' : 'listening.play');
  const hint = plays === 0 ? t('listening.limit', { count: allowed }) : plays < allowed ? t('listening.left', { count: allowed - plays }) : t('listening.used');
  return (
    <div className="rounded-lg border border-line bg-surface p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <button
          type="button"
          onClick={act}
          disabled={locked}
          className="inline-flex min-h-12 items-center gap-2.5 press rounded-lg bg-ink px-5 font-semibold text-bg hover:opacity-90 disabled:bg-line disabled:text-muted disabled:opacity-100"
        >
          {checked && playing ? <PauseIcon size={22} weight="fill" aria-hidden /> : playing ? <SpeakerHighIcon size={22} weight="fill" aria-hidden /> : <PlayIcon size={22} weight="fill" aria-hidden />}
          {label}
          <kbd aria-hidden className="hidden size-6 items-center justify-center rounded border border-current font-sans text-sm opacity-70 pointer-fine:inline-flex">P</kbd>
        </button>
        {/* One row of fixed height, so that nothing below moves while you listen. */}
        <div className="flex min-h-11 w-full items-center sm:w-auto">
          {checked ? (
            <label className="flex min-h-11 items-center gap-2.5">
              <input type="checkbox" checked={slow} onChange={(event) => setSlow(event.target.checked)} className="size-5" />
              {t('listening.slow')}
            </label>
          ) : <p aria-live="polite" className="text-muted">{hint}</p>}
        </div>
      </div>
      <div aria-hidden className="mt-3 h-1 overflow-hidden rounded-full bg-line"><div className="h-full bg-ink" style={{ width: `${position * 100}%` }} /></div>
      {state === 'failed' && <div className="mt-3"><Note tone="wrong">{t('listening.failed')}</Note></div>}
    </div>
  );
}

function Transcript({ exercise }: { exercise: Listening }) {
  const { t } = useTranslation();
  const dialogue = exercise.lines.length > 1;
  return (
    <div className="mt-4 border-t border-line pt-4">
      <h3>{t('listening.transcript')}</h3>
      <dl lang="de" className="mt-2 grid gap-1.5">
        {exercise.lines.map((line, i) => (
          <div key={i} className="flex gap-3">
            {dialogue && <dt className="w-12 shrink-0 text-muted">{line.voice.startsWith('w') ? 'Frau' : 'Mann'}</dt>}
            <dd className="min-w-0 flex-1"><Highlighted text={line.text} passages={[exercise.evidence]} /></dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The same control next to the main button, because the player may be out of sight while you read the text. */
function Replay({ recording: { state, play, pause } }: { recording: Recording }) {
  const { t } = useTranslation();
  const playing = state === 'playing';
  const label = t(playing ? 'listening.pause' : 'listening.again');
  return (
    <Button onClick={playing ? pause : play} aria-label={label} title={label} className="px-3!">
      {playing ? <PauseIcon size={22} weight="fill" aria-hidden /> : <PlayIcon size={22} weight="fill" aria-hidden />}
    </Button>
  );
}

/** Counts the plays, keeps them in the draft and shows the text once the answer has been checked. */
function useListening<T extends Listening>(props: TrainerProps<T>) {
  const { exercise, draft, onDraft, onResult } = props;
  const allowed = playsOf(useBlueprint(), exercise.examPart);
  const [answer, setAnswer] = useState<Draft>(() => (isDraft(draft) ? draft : { plays: 0, choice: null }));
  const [checked, setChecked] = useState(false);
  const change = (next: Draft) => {
    setAnswer(next);
    onDraft(next);
  };
  const recording = useRecording(recordingOf(exercise.id), () => !checked && change({ ...answer, plays: answer.plays + 1 }));

  return {
    checked,
    trainer: {
      ...props,
      draft: answer.choice,
      onDraft: (choice: unknown) => change({ ...answer, choice: choice as string }),
      onResult: (result: Parameters<typeof onResult>[0]) => {
        setChecked(true);
        onResult(result);
      },
    },
    stimulus: <Player recording={recording} plays={answer.plays} allowed={allowed} checked={checked} />,
    extra: <Replay recording={recording} />,
    // Without sound nobody should be stuck here.
    blocked: answer.plays === 0 && recording.state !== 'failed',
    after: <Transcript exercise={exercise} />,
  };
}

export function AudioChoiceTrainer(props: TrainerProps<AudioChoice>) {
  const { pick } = useLanguage();
  const { exercise } = props;
  const { checked, ...task } = useListening(props);
  return (
    <ChoiceTask
      {...task}
      question={<German>{exercise.question}</German>}
      direction={exercise.examPart === 'H1' ? 'pictures' : 'column'}
      options={exercise.options.map(({ text, meaning, picture }, i) => ({
        value: String(i),
        label: picture && meaning ? (
          <>
            <Picture picture={picture} />
            {/* Seeing the German words before listening would give the answer away. */}
            <span className={checked ? 'mt-1.5 block text-center leading-snug' : 'sr-only'}>
              {checked && <German className="block font-semibold">{text}</German>}
              <span className={checked ? 'block text-[0.95rem] text-muted' : ''}>{pick(meaning)}</span>
            </span>
          </>
        ) : <German>{text}</German>,
      }))}
      solution={String(exercise.correct)}
      explanation={exercise.explanation}
    />
  );
}

export function AudioTrueFalseTrainer(props: TrainerProps<AudioTrueFalse>) {
  const { exercise } = props;
  const { checked: _, ...task } = useListening(props);
  return (
    <ChoiceTask
      {...task}
      question={<German>{exercise.statement}</German>}
      direction="row"
      options={useTrueFalse()}
      solution={String(exercise.correct)}
      explanation={exercise.explanation}
    />
  );
}
