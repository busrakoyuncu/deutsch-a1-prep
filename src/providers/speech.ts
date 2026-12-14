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

export function speak(text: string): void {
  const voice = germanVoice();
  if (!synth || !voice) return;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.rate = 0.9;
  synth.speak(utterance);
}
