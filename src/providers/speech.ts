import { useSyncExternalStore } from 'react';

const synth: SpeechSynthesis | undefined = typeof window === 'undefined' ? undefined : window.speechSynthesis;

const germanVoice = () => {
  const voices = synth?.getVoices().filter((voice) => voice.lang.toLowerCase().replace('_', '-').startsWith('de')) ?? [];
  return voices.find((voice) => voice.localService && voice.lang === 'de-DE') ?? voices.find((voice) => voice.localService) ?? voices[0];
};

const subscribe = (listener: () => void) => {
  synth?.addEventListener?.('voiceschanged', listener);
  return () => synth?.removeEventListener?.('voiceschanged', listener);
};

/** False when the device has no German voice. The listen button is hidden then. */
export const useCanSpeak = () => useSyncExternalStore(subscribe, () => germanVoice() !== undefined);

/** Says a German text with the voice of the device. False when there is none. `onEnd` runs when it is over or was cut off. */
export function speak(text: string, onEnd?: () => void): boolean {
  const voice = germanVoice();
  if (!synth || !voice) return false;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.rate = 0.9;
  if (onEnd) utterance.onend = utterance.onerror = () => onEnd();
  synth.speak(utterance);
  return true;
}

export const stopSpeaking = (): void => synth?.cancel();
