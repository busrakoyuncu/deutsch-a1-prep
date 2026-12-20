import { MicrophoneIcon, SpeakerHighIcon, StopIcon } from '@phosphor-icons/react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { recordingOf } from '@/content/audio';
import type { Speaking } from '@/content/schema';
import { checkTurn, partnerLines, replyFor, SPEAK_MAX, SPEAK_POINTS, speakLevels, turnsOf, type PartnerLine, type SpeakFeedback, type SpeakFinding } from '@/core/speaking';
import { settingsStore, updateSettings } from '@/db/local';
import { useLanguage } from '@/i18n';
import { useDictation } from '@/providers/dictation';
import { useVoice, type Voice } from '@/providers/voice';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ExtraKeys } from '@/ui/ExtraKeys';
import { German, Mixed } from '@/ui/German';
import { Listen } from '@/ui/Listen';
import { Note } from '@/ui/Note';
import { Picture } from '@/ui/Picture';
import { useKeys } from '@/ui/useKeys';
import { speakingDraft, type SpeakingDraft, type SpeakingTurn } from './drafts';
import { Frame, useExam } from './Frame';
import { LevelRow } from './LevelRow';
import type { TrainerProps } from './types';

/** The card as it lies on the table in the exam: a theme and a word, or a picture. What it means stands below, because this is practice. */
function ExamCard({ exercise, bare }: { exercise: Speaking; /** As in the exam: without what it means. */ bare: boolean }) {
  const { pick } = useLanguage();
  return (
    <div className="card flex justify-center">
      <div className="paper w-full max-w-72 px-6 py-7 text-center">
        {exercise.type === 'speak_question' ? (
          <>
            <p lang="de" className="text-sm text-muted">Thema: {exercise.theme}</p>
            <p lang="de" className="mt-3 font-display text-3xl leading-tight font-semibold wrap-break-word">{exercise.word}</p>
          </>
        ) : (
          <Picture picture={exercise.picture} large />
        )}
        {!bare && <p className="mt-2 text-muted">{pick(exercise.meaning)}</p>}
      </div>
    </div>
  );
}

/** What the partner says: to hear, and to read along. */
function Partner({ exercise, line, voice, withCard = false }: { exercise: Speaking; line: PartnerLine; voice: Voice; withCard?: boolean }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  return (
    <Card label={t('speaking.partner')} tint>
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => voice.say(recordingOf(line.audio), line.de)}
          aria-label={`${t('common.listen')}: ${line.de}`}
          title={t('common.listen')}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-ink press text-paper hover:bg-ink-hover"
        >
          <SpeakerHighIcon size={20} weight={voice.speaking ? 'fill' : 'regular'} aria-hidden />
        </button>
        <p className="min-w-0 flex-1 pt-1.5">
          <German className="text-lg leading-snug font-semibold">{line.de}</German>
          <span className="mt-0.5 block text-muted">{pick(line.meaning)}</span>
        </p>
      </div>
      {/* The partner's card next to what the partner made of it: one more example of how a card becomes a sentence. */}
      {withCard && (
        <p className="mt-4 text-sm text-muted">
          {t('speaking.theirCard')}: <German className="font-semibold text-ink">{exercise.partner.word}</German> · {pick(exercise.partner.meaning)}
        </p>
      )}
    </Card>
  );
}

const order = { fix: 0, look: 1, good: 2 } as const;
const tones = { fix: 'wrong', look: 'info', good: 'right' } as const;

/** What the rules found in one turn. They only call the word order a mistake: everything else is a question to the learner. */
function Notes({ feedback }: { feedback: SpeakFeedback }) {
  const { t } = useTranslation();

  const textOf = (finding: SpeakFinding): string => {
    switch (finding.kind) {
      case 'form':
        switch (finding.turn) {
          case 'question':
            if (finding.verdict === 'good') return t('speaking.find.questionGood');
            return finding.seen === 'statement' ? t('speaking.find.questionStatement') : t('speaking.find.questionUnclear');
          case 'answer':
            return finding.verdict === 'good' ? t('speaking.find.answerGood') : t('speaking.find.answerQuestion');
          case 'request':
            return finding.verdict === 'good' ? t('speaking.find.requestGood') : t('speaking.find.requestUnclear');
          case 'reaction':
            return finding.verdict === 'good' ? t('speaking.find.reactionGood') : t('speaking.find.reactionUnclear');
        }
      // eslint-disable-next-line no-fallthrough
      case 'word':
        return finding.verdict === 'good' ? t('speaking.find.wordGood') : t('speaking.find.wordLook', { word: `<de>${finding.word}</de>` });
      case 'polite':
        return finding.verdict === 'good' ? t('speaking.find.politeGood') : t('speaking.find.politeLook');
      case 'order':
        return t(`message.order.${finding.issue}`);
      case 'start':
        return finding.verdict === 'good' ? t('speaking.find.startGood', { count: finding.seconds }) : t('speaking.find.startLook', { count: finding.seconds });
    }
  };

  if (feedback.findings.length === 0) return null;
  return (
    <ul className="mt-4 grid gap-3">
      {[...feedback.findings].sort((a, b) => order[a.verdict] - order[b.verdict]).map((finding, i) => (
        <li key={i}>
          <Note tone={tones[finding.verdict]}>
            <Mixed text={textOf(finding)} />
            {finding.kind === 'order' && (
              <span lang="de" className="mt-1 block">
                <span className="block text-muted">{finding.sentence}</span>
                {finding.suggestion && <span className="block font-semibold">→ {finding.suggestion}</span>}
              </span>
            )}
          </Note>
        </li>
      ))}
    </ul>
  );
}

/** Where a turn is said: a microphone that writes what it hears into a text field, and the field to type in or to correct. */
function SayBox({ label, value, onChange, onHeard, onSubmit }: {
  label: string;
  value: string;
  onChange: (text: string, spoken: boolean) => void;
  /** Runs at the first sound of the voice, before any word is known. */
  onHeard: () => void;
  onSubmit: () => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const { micUsed } = settingsStore.use();
  const { supported, listening, problem, start, stop } = useDictation((text) => onChange(text, true), onHeard);

  const toggle = () => {
    if (!supported) return;
    if (listening) return stop();
    if (!micUsed) updateSettings({ micUsed: true });
    start(value);
  };
  useKeys({ m: toggle });

  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (!event.repeat) onSubmit();
  };

  return (
    <div className="mt-6">
      <label htmlFor={id} className="font-semibold">{label}</label>
      <div className="mt-2 flex items-start gap-3">
        {supported && (
          <button
            type="button"
            onClick={toggle}
            aria-pressed={listening}
            aria-label={t(listening ? 'speaking.micStop' : 'speaking.mic')}
            title={t(listening ? 'speaking.micStop' : 'speaking.mic')}
            className={`inline-flex size-14 shrink-0 items-center justify-center rounded-full press ${listening ? 'bg-hue text-on-hue' : 'bg-ink text-paper hover:bg-ink-hover'}`}
          >
            {listening ? <StopIcon size={22} weight="fill" aria-hidden /> : <MicrophoneIcon size={24} weight="fill" aria-hidden />}
          </button>
        )}
        <textarea
          id={id}
          lang="de"
          rows={2}
          value={value}
          onChange={(event) => {
            // Typing takes over: what the microphone hears from now on would overwrite it.
            if (listening) stop();
            onChange(event.target.value, false);
          }}
          onKeyDown={keyDown}
          autoCorrect="off"
          spellCheck={false}
          className="field block min-h-14 min-w-0 flex-1 resize-none text-lg leading-snug"
        />
      </div>
      <p aria-live="polite" className="mt-2 text-sm text-muted">
        {listening ? t('speaking.listening') : problem ? t(`speaking.problem.${problem}`) : t(supported ? 'speaking.hint' : 'speaking.noMic')}
      </p>
      {/* Said before the microphone is used for the first time, and kept in the settings. */}
      {supported && !micUsed && <p className="mt-1 text-sm text-muted">{t('speaking.notice')}</p>}
    </div>
  );
}

/**
 * Speaking parts 2 and 3: a small conversation of two turns about one card.
 * You say something about your card and your partner answers. Then your partner says something and you answer.
 * Each turn is said (or typed), looked at with simple rules and then rated by the learner, like the examiners do.
 */
export function SpeakingTrainer({ exercise, draft, onDraft, onResult, next }: TrainerProps<Speaking>) {
  const { t } = useTranslation();
  const { pick, number } = useLanguage();
  const [state, setState] = useState(() => speakingDraft(draft));
  const voice = useVoice();
  const exam = useExam();
  /** When the card or the partner's line was there to react to. */
  const shownAt = useRef(0);
  const lines = partnerLines(exercise);
  const { turns, samples } = turnsOf(exercise);
  const { stage } = state;
  const at = stage < 2 ? 0 : 1;
  const turn = state.turns[at];
  const max = at === 0 ? SPEAK_POINTS.first : SPEAK_POINTS.second;
  const looking = stage === 1 || stage === 3;

  useEffect(() => {
    shownAt.current = Date.now();
  }, [stage]);

  const save = (next: SpeakingDraft) => {
    setState(next);
    onDraft(next);
  };
  const withTurn = (change: Partial<SpeakingTurn>): SpeakingDraft['turns'] => (at === 0 ? [{ ...turn, ...change }, state.turns[1]] : [state.turns[0], { ...turn, ...change }]);
  /** The time until the first sound or the first letter. It is taken once: a second try, after reading the samples, would always be quick. */
  const started = () => turn.ms ?? Math.max(0, Date.now() - shownAt.current);
  const feedbackOf = (index: 0 | 1) => checkTurn(turns[index], state.turns[index].text, index === 0 ? { word: exercise.word, stems: exercise.stems } : undefined, state.turns[index].ms);

  const check = () => {
    if (looking || turn.text.trim() === '') return;
    const found = feedbackOf(at);
    // Where the rules found nothing to ask about, full points are suggested. The learner can always change them.
    const clear = found.findings.every((finding) => finding.verdict === 'good' || finding.kind === 'start');
    if (at === 0) {
      const reply = lines.replies[replyFor(exercise, turn.text)] ?? lines.replies[0]!;
      voice.say(recordingOf(reply.audio), reply.de);
    }
    save({ stage: at === 0 ? 1 : 3, turns: withTurn({ level: turn.level ?? (clear ? max : undefined) }) });
    window.scrollTo(0, 0);
  };
  const again = () => {
    voice.stop();
    save({ stage: at === 0 ? 0 : 2, turns: withTurn({ text: '', level: undefined }) });
  };
  const toPartner = () => {
    if (state.turns[0].level === undefined) return;
    save({ ...state, stage: 2 });
    // The partner speaks first. The time until your answer starts counts from the end of the question.
    voice.say(recordingOf(lines.turn.audio), lines.turn.de, () => {
      shownAt.current = Date.now();
    });
    window.scrollTo(0, 0);
  };
  const finish = () => {
    const [first, second] = state.turns;
    if (first.level === undefined || second.level === undefined) return;
    voice.stop();
    onResult({
      points: first.level + second.level,
      maxPoints: SPEAK_MAX,
      responses: { turns: state.turns },
      errorTags: [...new Set([...feedbackOf(0).errorTags, ...feedbackOf(1).errorTags])],
      selfRated: true,
    });
    next.go();
  };
  const onward = at === 0 ? toPartner : finish;
  useKeys({ Enter: looking ? onward : check });

  // Saying a turn and looking at it are two screens. Each has its own key, so each takes the focus when it appears
  // and the pressed "Check" never turns into the next button under the finger.
  if (!looking) {
    return (
      <Frame key={`say-${at}`} extra={<ExtraKeys />} action={<Button look="primary" onClick={check} disabled={turn.text.trim() === ''}>{t('common.check')}</Button>}>
        {at === 1 && <div className="mb-8"><Partner exercise={exercise} line={lines.turn} voice={voice} withCard /></div>}
        <h2>{t(`speaking.task.${turns[at]}`)}</h2>
        {at === 0 && <div className="mt-4"><ExamCard exercise={exercise} bare={exam} /></div>}
        <SayBox
          label={t(`speaking.label.${turns[at]}`)}
          value={turn.text}
          onChange={(text, spoken) => save({ ...state, turns: withTurn({ text, spoken: turn.spoken || spoken, ms: started() }) })}
          onHeard={() => turn.ms === undefined && save({ ...state, turns: withTurn({ ms: started() }) })}
          onSubmit={check}
        />
      </Frame>
    );
  }

  const [full, half, none] = speakLevels(max);
  const levels = [{ value: full, text: t('speaking.full') }, { value: half, text: t('speaking.half') }, { value: none, text: t('speaking.none') }];
  const reply = lines.replies[replyFor(exercise, state.turns[0].text)] ?? lines.replies[0]!;
  const points = at === 0 ? turn.level : turn.level === undefined ? undefined : (state.turns[0].level ?? 0) + turn.level;

  return (
    <Frame
      key={`look-${at}`}
      verdict={{ tone: 'info', text: points === undefined ? t('speaking.rateFirst') : t('common.pointsOf', { points: number(points), max: at === 0 ? max : SPEAK_MAX }) }}
      extra={!exam && <Button onClick={again}>{t('speaking.again')}</Button>}
      action={<Button look="primary" onClick={onward} disabled={turn.level === undefined}>{at === 0 ? t('speaking.onward') : next.label}</Button>}
    >
      {/* Reading order: the conversation as it went, what the rules found, sentences to compare with, and the points. */}
      <div className="grid gap-4 wide:gap-5">
        {at === 1 && <Partner exercise={exercise} line={lines.turn} voice={voice} />}
        <Card label={t('speaking.said')}>
          <p lang="de" className="paper p-4 text-lg leading-snug wrap-break-word">{turn.text.trim()}</p>
          <Notes feedback={feedbackOf(at)} />
        </Card>
        {at === 0 && <Partner exercise={exercise} line={reply} voice={voice} />}
        <Card label={t(`speaking.samples.${turns[at]}`)}>
          {/* A picture card has no word on it. Here is the word, with its article. */}
          {at === 0 && exercise.type === 'speak_request' && (
            <p className="mb-4 text-muted">{t('speaking.yourCard')}: <German className="font-semibold text-ink">{exercise.word}</German> · {pick(exercise.meaning)}</p>
          )}
          <ul className="grid gap-3">
            {samples[at].map((sample) => (
              <li key={sample.de} className="flex items-start gap-1">
                <span className="min-w-0 flex-1 pt-1.5">
                  <German className="text-lg leading-snug font-semibold">{sample.de}</German>
                  <span className="mt-0.5 block text-muted">{pick(sample.meaning)}</span>
                </span>
                <Listen text={sample.de} />
              </li>
            ))}
          </ul>
        </Card>
        <Card label={t('speaking.points')}>
          <LevelRow name={`level-${at}`} label={t('speaking.rate')} levels={levels} value={turn.level} onChange={(level) => save({ ...state, turns: withTurn({ level }) })} />
          <p className="mt-5 text-sm text-muted">{t('speaking.limits')}</p>
        </Card>
      </div>
    </Frame>
  );
}
