import { createHash } from 'node:crypto';
import type { Exercise, Listening, Speaking, VoiceId } from '../src/content/schema';
import { spoken } from '../src/core/german/spoken';
import { isSpeaking, partnerLines } from '../src/core/speaking';

interface Voice {
  model: string;
  speaker?: number;
  /** Above 1 is slower. Set so that every voice reaches an A1 pace of about 130 to 150 words a minute. */
  pace: number;
  /** Above 1 is higher. Makes a second person out of a good voice. */
  pitch: number;
  /** How much the rhythm varies. */
  rhythm: number;
}

/** Program voices behind the voice ids in the content files. Change one here and run `npm run audio`. */
export const voices: Record<VoiceId, Voice> = {
  w1: { model: 'de_DE-kerstin-medium', pace: 1.25, pitch: 1, rhythm: 0.333 },
  m1: { model: 'de_DE-thorsten-medium', pace: 1.6, pitch: 1, rhythm: 0.333 },
  w2: { model: 'de_DE-kerstin-medium', pace: 1.25, pitch: 1.1, rhythm: 0.333 },
  m2: { model: 'de_DE-thorsten-medium', pace: 1.6, pitch: 0.89, rhythm: 0.333 },
  // These two were trained on audiobooks and stumble in short sentences, so they only speak announcements and messages.
  w3: { model: 'de_DE-mls-medium', speaker: 51, pace: 1.2, pitch: 1, rhythm: 0.1 },
  m3: { model: 'de_DE-mls-medium', speaker: 85, pace: 1.2, pitch: 1, rhythm: 0.1 },
};

/** Announcements start with a chime, phone messages with a beep and they sound like a phone. */
const sounds = { H1: 'room', H2: 'announcement', H3: 'phone' } as const;

/** Raise this after a change in `build_audio.py`, so that every file is made again. */
const VERSION = 1;

export interface AudioJob {
  id: string;
  sound: (typeof sounds)[keyof typeof sounds];
  lines: (Voice & { text: string })[];
}

export const isListening = (item: Exercise): item is Listening => item.type === 'audio_choice' || item.type === 'audio_truefalse';

type Hashed = { job: AudioJob; hash: string };
const hashed = (job: AudioJob): Hashed => ({ job, hash: createHash('sha256').update(JSON.stringify([VERSION, job])).digest('hex').slice(0, 16) });

export const jobOf = (item: Listening): Hashed =>
  hashed({ id: item.id, sound: sounds[item.examPart], lines: item.lines.map(({ voice, text, say }) => ({ text: say ?? spoken(text), ...voices[voice] })) });

/** A speaking card has one short recording for every line its partner can say. */
export function partnerJobs(item: Speaking): Hashed[] {
  const { replies, turn } = partnerLines(item);
  return [...replies, turn].map((line) => hashed({ id: line.audio, sound: 'room', lines: [{ text: spoken(line.de), ...voices[item.voice] }] }));
}

/** Every recording the exercises need. */
export const jobsOf = (items: Exercise[]): Hashed[] => items.flatMap((item) => (isListening(item) ? [jobOf(item)] : isSpeaking(item) ? partnerJobs(item) : []));
