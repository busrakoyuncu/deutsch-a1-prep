import { useEffect, useRef, useState } from 'react';

export interface Recording {
  state: 'ready' | 'playing' | 'paused' | 'failed';
  /** How far it has played, 0 to 1. */
  position: number;
  slow: boolean;
  /** Plays from the start, or goes on after a pause. */
  play: () => void;
  pause: () => void;
  setSlow: (slow: boolean) => void;
}

const SLOW = 0.8;

/** One audio file. `onStart` runs when it is really heard from the beginning, so a failed download never counts as a play. */
export function useRecording(src: string, onStart: () => void): Recording {
  const audio = useRef<HTMLAudioElement>(null);
  const started = useRef(onStart);
  const [state, setState] = useState<Recording['state']>('ready');
  const [position, setPosition] = useState(0);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    started.current = onStart;
  });

  useEffect(() => {
    const element = new Audio(src);
    element.preload = 'auto';
    audio.current = element;
    let fresh = true;
    const finish = () => {
      fresh = true;
      setState('ready');
      setPosition(0);
    };
    const on = {
      playing: () => {
        setState('playing');
        if (fresh) started.current();
        fresh = false;
      },
      // At the end browsers report "pause" a moment before "ended". Both mean the same then.
      pause: () => (element.ended ? finish() : setState((now) => (now === 'playing' ? 'paused' : now))),
      ended: () => element.ended && finish(),
      timeupdate: () => setPosition(element.duration > 0 && !element.ended ? element.currentTime / element.duration : 0),
      error: () => setState('failed'),
    };
    for (const [name, listener] of Object.entries(on)) element.addEventListener(name, listener);
    return () => {
      for (const [name, listener] of Object.entries(on)) element.removeEventListener(name, listener);
      element.pause();
      element.removeAttribute('src');
      element.load();
    };
  }, [src]);

  return {
    state,
    position,
    slow,
    play: () => {
      const element = audio.current;
      if (!element) return;
      if (element.error) element.load();
      element.playbackRate = slow ? SLOW : 1;
      element.play().catch((error: unknown) => {
        // Leaving or pausing while it loads is not a failure.
        if (!(error instanceof DOMException && error.name === 'AbortError')) setState('failed');
      });
    },
    pause: () => audio.current?.pause(),
    setSlow: (next) => {
      setSlow(next);
      if (audio.current) audio.current.playbackRate = next ? SLOW : 1;
    },
  };
}
