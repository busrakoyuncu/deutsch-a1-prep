import { useEffect, useRef, useState } from 'react';
import { joinHeard } from '@/core/speaking';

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

/** Why nothing was heard: the microphone is not allowed, the service cannot be reached, nobody spoke, or something else. */
export type DictationProblem = 'blocked' | 'offline' | 'silent' | 'failed';

const problems: Partial<Record<SpeechRecognitionErrorCode, DictationProblem>> = {
  'not-allowed': 'blocked',
  'service-not-allowed': 'blocked',
  'audio-capture': 'blocked',
  network: 'offline',
  'no-speech': 'silent',
};

export interface Dictation {
  /** False where the browser cannot turn speech into text. Typing always works. */
  supported: boolean;
  listening: boolean;
  problem?: DictationProblem;
  /** Starts to listen. What is heard is added to `before`, the text that is already there. */
  start: (before: string) => void;
  stop: () => void;
}

/**
 * Turns German speech into text with the browser's own speech recognition. In Chrome the sound goes to Google for that.
 * `onText` gets the whole text each time more is heard, `onHeard` runs once at the first sound of a voice.
 */
export function useDictation(onText: (text: string) => void, onHeard: () => void): Dictation {
  const Recognizer = recognizerClass();
  const active = useRef<Recognizer>(null);
  const handlers = useRef({ onText, onHeard });
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<DictationProblem>();

  useEffect(() => {
    handlers.current = { onText, onHeard };
  });

  // Leaving the screen ends the listening. Nothing that arrives later is written anywhere.
  useEffect(() => () => {
    const recognizer = active.current;
    if (!recognizer) return;
    recognizer.onresult = recognizer.onerror = recognizer.onend = recognizer.onspeechstart = null;
    recognizer.abort();
  }, []);

  const start = (before: string) => {
    if (!Recognizer || active.current) return;
    const recognizer = new Recognizer();
    recognizer.lang = 'de-DE';
    // A learner pauses in the middle of a sentence. Listening goes on until it is stopped.
    recognizer.continuous = true;
    recognizer.interimResults = true;
    let heard = false;
    const note = () => {
      if (!heard) handlers.current.onHeard();
      heard = true;
    };
    recognizer.onspeechstart = note;
    recognizer.onresult = (event) => {
      note();
      const said = joinHeard(Array.from(event.results, (result) => result[0]?.transcript ?? ''));
      handlers.current.onText([before.trim(), said].filter(Boolean).join(' '));
    };
    recognizer.onerror = (event) => {
      if (event.error !== 'aborted') setProblem(problems[event.error] ?? 'failed');
    };
    recognizer.onend = () => {
      if (active.current === recognizer) active.current = null;
      setListening(false);
    };
    try {
      recognizer.start();
    } catch {
      setProblem('failed');
      return;
    }
    active.current = recognizer;
    setProblem(undefined);
    setListening(true);
  };

  return { supported: Recognizer !== undefined, listening, problem, start, stop: () => active.current?.stop() };
}
