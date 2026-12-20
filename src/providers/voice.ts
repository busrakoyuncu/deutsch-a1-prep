import { useEffect, useRef, useState } from 'react';
import { speak, stopSpeaking } from './speech';

export interface Voice {
  speaking: boolean;
  /** Says one line: its recording, or else the German voice of the device. `onEnd` runs when it is over, also when nothing could be played. */
  say: (src: string, text: string, onEnd?: () => void) => void;
  stop: () => void;
}

/** The voice of the partner in the speaking exercises. One line at a time: a new line ends the one before. */
export function useVoice(): Voice {
  const audio = useRef<HTMLAudioElement>(null);
  /** Counts the lines, so that the end of an older one is not taken for the end of this one. */
  const line = useRef(0);
  const [speaking, setSpeaking] = useState(false);

  const stop = () => {
    line.current += 1;
    audio.current?.pause();
    stopSpeaking();
    setSpeaking(false);
  };
  useEffect(() => () => {
    line.current += 1;
    audio.current?.pause();
    stopSpeaking();
  }, []);

  const say = (src: string, text: string, onEnd?: () => void) => {
    stop();
    const mine = line.current;
    const end = () => {
      if (line.current !== mine) return;
      line.current += 1;
      setSpeaking(false);
      onEnd?.();
    };
    const withDevice = () => {
      if (line.current !== mine) return;
      if (!speak(text, end)) end();
    };
    setSpeaking(true);
    if (!src) return withDevice();
    // One element for every line: once a tap has let it play, phones let it play again without one.
    const element = (audio.current ??= new Audio());
    element.onended = end;
    element.onerror = withDevice;
    element.src = src;
    element.play().catch((error: unknown) => {
      // Stopped or replaced by the next line.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      // Nothing was tapped yet, so the browser stays silent. The button next to the line plays it.
      if (error instanceof DOMException && error.name === 'NotAllowedError') return end();
      withDevice();
    });
  };

  return { speaking, say, stop };
}
