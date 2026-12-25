import { useEffect, useRef, useState } from 'react';
import { joinHeard } from '@/core/speaking';
import { stopSpeaking } from './speech';

/**
 * The part of the browser's speech recognition that is used here. Chrome and Safari still call it by its old name,
 * and TypeScript knows only its events.
 */
interface Recognizer {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  onaudiostart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type RecognizerClass = new () => Recognizer;

const recognizerClass = (): RecognizerClass | undefined => {
  if (typeof window === 'undefined') return undefined;
  const scope = window as unknown as { SpeechRecognition?: RecognizerClass; webkitSpeechRecognition?: RecognizerClass };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
};

/** A phone or a tablet: its main pointer is a finger. */
const onPhone = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

/** Milliseconds until a phone that listens is given up on: without any text, after the last text, and after the stop button. */
const NO_TEXT = 10_000;
const NO_MORE_TEXT = 4_000;
const AFTER_STOP = 2_500;

/**
 * Why there is no text: the microphone is not allowed, the device has speech recognition turned off, the service cannot
 * be reached, nobody spoke, the microphone was on but no text ever came, or something else.
 */
export type DictationProblem = 'blocked' | 'service' | 'offline' | 'silent' | 'nothing' | 'failed';

const problems: Partial<Record<SpeechRecognitionErrorCode, DictationProblem>> = {
  'not-allowed': 'blocked',
  'service-not-allowed': 'service',
  'audio-capture': 'blocked',
  network: 'offline',
  'no-speech': 'silent',
};

export interface Dictation {
  /** False where the browser cannot turn speech into text. Typing always works. */
  supported: boolean;
  /** On a phone it listens to one sentence and stops by itself. */
  once: boolean;
  listening: boolean;
  problem?: DictationProblem;
  /** Starts to listen. What is heard is added to `before`, the text that is already there. */
  start: (before: string) => void;
  /** Ends the listening. What was said until now is still written. */
  stop: () => void;
  /** Ends it at once, and nothing more is written. */
  cancel: () => void;
}

/**
 * Turns German speech into text with the browser's own speech recognition. In Chrome the sound goes to Google for that.
 * `onText` gets the whole text each time more is heard, `onHeard` runs once at the first sound of a voice.
 */
export function useDictation(onText: (text: string) => void, onHeard: () => void): Dictation {
  const Recognizer = recognizerClass();
  const active = useRef<Recognizer>(null);
  const finish = useRef<(() => void) | null>(null);
  const waitForEnd = useRef<(() => void) | null>(null);
  const handlers = useRef({ onText, onHeard });
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<DictationProblem>();

  useEffect(() => {
    handlers.current = { onText, onHeard };
  });

  // Leaving the screen ends the listening. Nothing that arrives later is written anywhere.
  useEffect(() => () => finish.current?.(), []);

  const start = (before: string) => {
    if (!Recognizer || active.current) return;
    // A voice of the app that is still speaking would be heard, and some phones do not listen while a sound is playing.
    stopSpeaking();
    const recognizer = new Recognizer();
    const once = onPhone();
    recognizer.lang = 'de-DE';
    // A learner pauses in the middle of a sentence, so a computer listens until it is stopped. Phones often send no text
    // at all that way. There it is one sentence at a time, and what is said after the next press is added to it.
    recognizer.continuous = !once;
    recognizer.interimResults = true;
    let heard = false;
    let written = false;
    let failed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const end = (reason?: DictationProblem) => {
      clearTimeout(timer);
      recognizer.onresult = recognizer.onerror = recognizer.onend = recognizer.onspeechstart = recognizer.onaudiostart = null;
      active.current = null;
      finish.current = null;
      recognizer.abort();
      setListening(false);
      if (reason) setProblem(reason);
    };
    /** Some phones never say that they are done, or hear a voice and send nothing. The button must not hang then. */
    const endIn = (ms: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => end(written || failed ? undefined : 'nothing'), ms);
    };
    const note = () => {
      if (!heard) handlers.current.onHeard();
      heard = true;
    };
    recognizer.onspeechstart = note;
    // Runs after the question whether the microphone may be used, however long that stays open.
    recognizer.onaudiostart = () => {
      if (once && !written) endIn(NO_TEXT);
    };
    recognizer.onresult = (event) => {
      note();
      const said = joinHeard(Array.from(event.results, (result) => result[0]?.transcript ?? ''));
      if (said === '') return;
      written = true;
      handlers.current.onText([before.trim(), said].filter(Boolean).join(' '));
      if (once) endIn(NO_MORE_TEXT);
    };
    recognizer.onerror = (event) => {
      if (event.error === 'aborted') return;
      failed = true;
      setProblem(problems[event.error] ?? 'failed');
    };
    recognizer.onend = () => end(written || failed ? undefined : 'silent');
    try {
      recognizer.start();
    } catch {
      setProblem('failed');
      return;
    }
    active.current = recognizer;
    finish.current = end;
    waitForEnd.current = () => endIn(AFTER_STOP);
    setProblem(undefined);
    setListening(true);
  };

  const stop = () => {
    if (!active.current) return;
    waitForEnd.current?.();
    active.current.stop();
  };

  return { supported: Recognizer !== undefined, once: onPhone(), listening, problem, start, stop, cancel: () => finish.current?.() };
}
