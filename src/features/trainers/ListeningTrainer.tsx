import { PauseIcon, PlayIcon, SpeakerHighIcon } from '@phosphor-icons/react';
import { useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { recordingOf } from '@/content/audio';
import { useBlueprint } from '@/content/exam';
import type { AudioChoice, AudioTrueFalse, Listening } from '@/content/schema';
import { playsOf } from '@/core/scoring';
import { useLanguage } from '@/i18n';
import { useRecording, type Recording } from '@/providers/recording';
import { ShareBar } from '@/ui/Bar';
import { Button } from '@/ui/Button';
import { German, Highlighted } from '@/ui/German';
import { Note } from '@/ui/Note';
import { Picture } from '@/ui/Picture';
import { useKeys } from '@/ui/useKeys';
import { ChoiceTask } from './ChoiceTask';
import { useExam } from './Frame';
import { listeningDraft, type ListeningDraft } from './drafts';
import { useTrueFalse } from './simple';
import type { TrainerProps } from './types';

/** Before the answer: as often as in the exam and without a pause. Afterwards: as often as you like. */
function Player({ recording, plays, allowed, checked }: { recording: Recording; plays: number; allowed: number; checked: boolean }) {
  const { t } = useTranslation();
  const exam = useExam();
  const { state, position, slow, play, pause, setSlow } = recording;
  const playing = state === 'playing';
  // A phone call or pulled-out headphones can pause it. Going on does not count as another play.
  const paused = state === 'paused';
  const locked = !checked && (playing || (plays >= allowed && !paused));
  const act = checked && playing ? pause : play;
  useKeys({ p: () => !locked && act() });

  const label = checked ? t(playing ? 'listening.pause' : 'listening.again') : t(playing ? 'listening.playing' : paused ? 'common.continue' : 'listening.play');
  const hint = plays === 0 ? t('listening.limit', { count: allowed }) : plays < allowed ? t('listening.left', { count: allowed - plays }) : t(exam ? 'listening.usedExam' : 'listening.used');
  return (
    <div>
      <div className="flex items-center gap-4">
        {/* The one round control of an exercise. Its name says what it does now: Play, Playing, Listen again, Pause. */}
        <button
          type="button"
          onClick={act}
          disabled={locked}
          aria-label={label}
          className={`inline-flex size-14 shrink-0 items-center justify-center rounded-full press ${locked && !playing ? 'bg-track text-muted' : 'bg-ink text-paper enabled:hover:bg-ink-hover'}`}
        >
          {checked && playing ? <PauseIcon size={24} weight="fill" aria-hidden /> : playing ? <SpeakerHighIcon size={24} weight="fill" aria-hidden /> : <PlayIcon size={24} weight="fill" aria-hidden />}
        </button>
        <div className="min-w-0 flex-1">
          <p aria-hidden className="flex items-center gap-2 font-semibold">{label}<kbd className="key">P</kbd></p>
          {/* One row of fixed height, so that nothing below moves while you listen. */}
          <div className="flex min-h-8 items-center">
            {checked ? (
              <label className="flex min-h-8 items-center gap-2.5">
                <input type="checkbox" checked={slow} onChange={(event) => setSlow(event.target.checked)} className="size-5" />
                {t('listening.slow')}
              </label>
            ) : (
              <p className="flex items-center gap-2.5 text-sm text-muted">
                {/* A filled dot is a play you still have. */}
                <span aria-hidden className="flex gap-1">
                  {Array.from({ length: allowed }, (_, i) => <span key={i} className={`size-2.5 rounded-full ${i < allowed - plays ? 'bg-ink' : 'border-[1.5px] border-stone'}`} />)}
                </span>
                <span aria-live="polite">{hint}</span>
              </p>
            )}
          </div>
        </div>
      </div>
      {/* How far the recording is, in ink like the button that plays it. */}
      <div className="mt-3" style={{ '--hue': 'var(--ink)' } as CSSProperties}><ShareBar share={position} /></div>
      {state === 'failed' && <div className="mt-3"><Note tone="error">{t('listening.failed')}</Note></div>}
    </div>
  );
}

function Transcript({ exercise }: { exercise: Listening }) {
  const { t } = useTranslation();
  const dialogue = exercise.lines.length > 1;
  return (
    <div className="mt-6">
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
  const [answer, setAnswer] = useState(() => listeningDraft(draft));
  const [checked, setChecked] = useState(false);
  const change = (next: ListeningDraft) => {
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
              <span className={checked ? 'block text-sm text-muted' : ''}>{pick(meaning)}</span>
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
