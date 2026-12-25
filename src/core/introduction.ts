import { numberWord } from './german/spoken';
import { editDistance } from './german/text';
import { finiteForms } from './german/verbs';
import { checkWordOrder, type OrderIssue } from './german/word-order';
import { plain } from './speaking';

/** The words on the card of speaking part 1, in the order of the exam. */
export const introductionCard = ['Name?', 'Alter?', 'Land?', 'Wohnort?', 'Sprachen?', 'Beruf?', 'Hobby?'] as const;

export interface IntroductionData {
  name: string;
  age: string;
  country: string;
  city: string;
  languages: string;
  job: string;
  hobby: string;
}

const valueOf = (data: IntroductionData, key: keyof IntroductionData) => data[key].trim().replace(/[.]+$/, '');

/** The sentences for "sich vorstellen" with the field each one comes from, in the order the exam card lists them. */
function sentencesByField(data: IntroductionData): { key: keyof IntroductionData; sentence: string }[] {
  const value = (key: keyof IntroductionData) => valueOf(data, key);
  const several = /,|\bund\b/.test(value('hobby'));
  const sentences: { key: keyof IntroductionData; sentence: string }[] = [
    { key: 'name', sentence: `Ich heiße ${value('name')}.` },
    { key: 'age', sentence: `Ich bin ${value('age')} Jahre alt.` },
    { key: 'country', sentence: `Ich komme aus ${value('country')}.` },
    { key: 'city', sentence: `Ich wohne in ${value('city')}.` },
    { key: 'languages', sentence: `Ich spreche ${value('languages')}.` },
    { key: 'job', sentence: `Ich bin ${value('job')} von Beruf.` },
    { key: 'hobby', sentence: several ? `Meine Hobbys sind ${value('hobby')}.` : `Mein Hobby ist ${value('hobby')}.` },
  ];
  return sentences.filter(({ key }) => value(key) !== '');
}

/** Builds the sentences for "sich vorstellen" from the filled fields. */
export const introductionSentences = (data: IntroductionData): string[] => sentencesByField(data).map(({ sentence }) => sentence);

/** "Elif" becomes "E – L – I – F". Letters outside the German alphabet stay as they are, and "ß" stays one letter instead of turning into "SS". */
export const spelled = (word: string): string =>
  [...word.trim()].filter((letter) => letter !== ' ').map((letter) => (letter === 'ß' ? letter : letter.toLocaleUpperCase('de'))).join(' – ');

/**
 * What was heard of one sentence. `good`: the sentence with its detail. `detail`: the sentence, but another detail, which can
 * also be a name the browser misheard. `sentence`: only the detail, without a sentence around it. `missing`: neither.
 */
export interface IntroductionFinding {
  key: keyof IntroductionData;
  /** The sentence the learner wrote, to compare with. */
  sentence: string;
  verdict: 'good' | 'detail' | 'sentence' | 'missing';
  /** A word order that is surely wrong, in the sentence that was heard. */
  order?: { issue: OrderIssue; said: string; suggestion?: string };
}

/** The words that show which detail a sentence is about. There is more than one right way to say each. */
const cues: Record<keyof IntroductionData, string[]> = {
  name: ['heiße', 'name', 'bin'],
  age: ['jahre', 'bin'],
  country: ['komme', 'aus'],
  city: ['wohne', 'lebe'],
  languages: ['spreche', 'sprache', 'sprachen', 'muttersprache'],
  job: ['beruf', 'arbeite', 'bin'],
  hobby: ['hobby', 'hobbys', 'hobbies', 'gern', 'gerne', 'mag', 'liebe', 'freizeit'],
};
/** Small words inside a detail that say nothing about whether it was heard. */
const small = new Set(['und', 'der', 'die', 'das', 'den', 'dem', 'ein', 'eine', 'bisschen', 'in', 'aus', 'als']);

/** Speech recognition writes "30", a learner may write "dreißig". Both become the word. */
const wordsOf = (text: string): string[] =>
  plain(text.replace(/\d+/g, (digits) => (Number(digits) <= 9999 ? ` ${numberWord(Number(digits))} ` : digits))).split(' ').filter(Boolean);

/** One slip is forgiven in longer words ("koche" for "Kochen"), but never in a number. */
const sameWord = (a: string, b: string, exact: boolean) => a === b || (!exact && Math.min(a.length, b.length) >= 5 && editDistance(a, b) <= 1);

function hasDetail(said: string[], detail: string, exact: boolean): boolean {
  const all = wordsOf(detail);
  const telling = all.filter((word) => !small.has(word));
  const wanted = telling.length > 0 ? telling : all;
  // "Software Entwickler" and "Softwareentwickler" are the same job.
  const joined = wanted.join('');
  if (!exact && joined.length >= 5 && said.join('').includes(joined)) return true;
  return wanted.every((word) => said.some((other) => sameWord(word, other, exact)));
}

/** Speech recognition writes no full stops. In an introduction a new sentence nearly always starts with "ich" or "mein". */
const pieces = (said: string): string[] => said.split(/[.!?\n]+|(?=(?<![\p{L}\d])(?:ich|meine?)(?![\p{L}\d]))/iu).map((piece) => piece.trim()).filter(Boolean);

const verbs = new Set(['heiße', 'heisse', 'bin', 'komme', 'wohne', 'lebe', 'spreche', 'arbeite']);

/** The word order of one piece, as far as it is surely wrong. */
function orderOf(piece: string, before = ''): IntroductionFinding['order'] {
  const said = piece.replace(/[\s,]+(?:und)?$/i, '');
  // Only a piece that starts with its own subject is a whole sentence: "In Berlin wohne | ich" was cut in the middle.
  // After "weil" the verb belongs at the end.
  if (!/^(?:ich|meine?)\b/i.test(said) || /(?<!\p{L})(?:weil|dass|wenn|ob|wo|wie|was|als|seit)$/iu.test(before)) return undefined;
  const result = checkWordOrder(`${said}.`);
  if (result.status === 'error' && result.issue) return { issue: result.issue, said, suggestion: result.suggestion };
  // "Ich in Berlin wohne": the general check leaves this open, but in an introduction it can only be a mistake.
  const words = said.split(/\s+/);
  const last = words.at(-1)!;
  if (words[0]!.toLowerCase() === 'ich' && words.length > 2 && verbs.has(last.toLowerCase()) && !words.slice(1, -1).some((word) => finiteForms.has(word.toLowerCase()))) {
    return { issue: 'verb-second', said, suggestion: `Ich ${last} ${words.slice(1, -1).join(' ')}.` };
  }
  return undefined;
}

/** Compares a spoken introduction with the details the learner wrote. The order of the sentences does not matter. */
export function checkIntroduction(data: IntroductionData, said: string): IntroductionFinding[] {
  const heard = pieces(said).map((text) => ({ text, words: wordsOf(text) }));
  return sentencesByField(data).map(({ key, sentence }) => {
    const about = (words: string[]) => cues[key].some((cue) => words.includes(plain(cue)));
    const detail = (words: string[]) => hasDetail(words, valueOf(data, key), key === 'age');
    const match = heard.find(({ words }) => about(words) && detail(words));
    if (match) {
      const order = orderOf(match.text, heard[heard.indexOf(match) - 1]?.text);
      return { key, sentence, verdict: 'good', order };
    }
    if (heard.some(({ words }) => detail(words))) return { key, sentence, verdict: 'sentence' };
    // "Ich bin …" can be the name, the age or the job, so it does not show that this detail was meant.
    const meant = heard.some(({ words }) => cues[key].some((cue) => cue !== 'bin' && words.includes(plain(cue))));
    return { key, sentence, verdict: meant ? 'detail' : 'missing' };
  });
}
