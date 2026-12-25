import { numberOf } from './german/numbers';
import type { QuestionKind, Said, Speaking } from '@/content/schema';
import { numberWord } from './german/spoken';
import { editDistance, normalizeLoose } from './german/text';
import { finiteForms } from './german/verbs';
import { checkWordOrder, splitClauses, type OrderIssue } from './german/word-order';

/** A card of speaking part 2 or 3. */
export const isSpeaking = <T extends { type: string }>(item: T): item is Extract<T, { type: Speaking['type'] }> => item.type === 'speak_question' || item.type === 'speak_request';

/** What you say in the two speaking parts: a question and an answer in part 2, a request and a reaction in part 3. */
export type Turn = 'question' | 'answer' | 'request' | 'reaction';

/**
 * `good`: the rule is met. `fix`: a mistake the rules are sure about. `look`: the learner should check, the rules cannot tell.
 * Spoken German is judged by whether it is understood, so only the word order is ever called a mistake.
 */
export type SpeakFinding =
  | { kind: 'form'; verdict: 'good' | 'look'; turn: Turn; seen?: 'statement' | 'question' }
  | { kind: 'word'; verdict: 'good' | 'look'; word: string }
  | { kind: 'polite'; verdict: 'good' | 'look' }
  | { kind: 'order'; verdict: 'fix'; issue: OrderIssue; sentence: string; suggestion?: string }
  | { kind: 'start'; verdict: 'good' | 'look'; seconds: number };

export interface SpeakFeedback {
  findings: SpeakFinding[];
  /** Error tags for progress tracking. */
  errorTags: string[];
}

/** The first turn of a card earns 2 points, the second 1. The exam has two cards per part, so 6 points. */
export const SPEAK_POINTS = { first: 2, second: 1 } as const;
export const SPEAK_MAX = SPEAK_POINTS.first + SPEAK_POINTS.second;
/** Full points, half of them, or none: the three levels of the official marking. */
export const speakLevels = (max: number): [number, number, number] => [max, max / 2, 0];

/** Up to here the start counts as quick. */
const QUICK_START_MS = 8_000;
/** From here on it counts as slow, and practice says so on the part's page. */
export const SLOW_START_MS = 15_000;
/** After this long the learner was doing something else, so nothing is said about it. */
const NO_MEASURE_MS = 60_000;

const wordsOf = (text: string): string[] => text.toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
/** "bitte" and "danke" look like verb forms and are almost never meant as verbs when speaking. */
const hasVerb = (words: string[]): boolean => words.some((word) => finiteForms.has(word) && word !== 'bitte' && word !== 'danke');
/** Without umlauts in any spelling, so "Fruhstuck", "Fruehstueck" and "Frühstück" are one word. */
export const plain = (text: string): string => normalizeLoose(text).replace(/([aou])e/g, '$1');

/** A speech program writes numbers as digits. The texts spell them, so the digits are spelled too. */
const spelled = (text: string) => text.replace(/\d+/g, (digits) => (Number(digits) <= 9999 ? ` ${numberWord(Number(digits))} ` : digits));

/**
 * Whether a sentence was said as it stands there. Capitals, dots and marks do not count, "12" is "zwölf", and digits
 * said one after the other ("zwei, vier, sieben") are the same as the number a speech program makes of them ("247").
 */
export function saidAs(said: string, line: string): boolean {
  const joined = (text: string) => plain(spelled(text)).replace(/\s/g, '');
  const digits = (text: string) => text.replace(/[\p{P}\p{S}]/gu, ' ').split(/\s+/).map((word) => numberOf(word) ?? plain(word)).join('');
  return joined(said) === joined(line) || digits(said) === digits(line);
}

const subjects = new Set(['ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr', 'man']);
const prepositions = new Set('um seit mit bis von für in aus an auf bei zu nach'.split(' '));
/** Said before the sentence itself starts. */
const openers = new Set(['entschuldigung', 'und', 'also', 'ja', 'nein', 'doch', 'okay', 'ok', 'äh', 'hm', 'oh', 'hallo']);
/** What follows the verb in a question that starts with it: "Haben Sie …?", "Ist das …?", "Kommt deine Familie …?" */
const afterVerb = new Set([...subjects, 'das', 'der', 'die', 'dein', 'deine', 'ihre', 'hier', 'jemand']);
const questionWords: Record<string, QuestionKind | 'other'> = {
  was: 'was', wann: 'wann', wo: 'wo', wohin: 'wohin', woher: 'other', wer: 'wer', wen: 'wer', wem: 'wer', warum: 'warum', wieso: 'warum',
  welche: 'welche', welcher: 'welche', welches: 'welche', welchen: 'welche', welchem: 'welche',
};

function sentenceWords(text: string): string[] {
  let words = wordsOf(text);
  if (words[0] === 'entschuldigen' && words[1] === 'sie') words = words.slice(2);
  while (words.length > 1 && openers.has(words[0]!)) words = words.slice(1);
  return words;
}

/**
 * "Kochen Sie gern?": a verb in front and the person right after it. That is surely a question (or a polite request).
 * With `generous`, any known verb in front counts, as in "Kostet Brot viel". "Trinke gern Kaffee." is an answer that starts the same way.
 */
const startsWithVerb = ([first = '', second = '']: string[], generous: boolean): boolean => {
  if (subjects.has(first)) return false;
  if (afterVerb.has(second)) return finiteForms.has(first) || /(en|st|t|e)$/.test(first);
  return generous && finiteForms.has(first);
};

/**
 * The kind of question that was asked, or `undefined` if it is none the rules know.
 * `other` is a question whose kind makes no difference to the answer.
 * `generous` is for a turn that is meant to be a question: there, a verb in front is enough.
 */
export function questionKind(text: string, generous = false): QuestionKind | 'other' | undefined {
  const words = sentenceWords(text);
  const [first = ''] = words;
  // "Um wie viel Uhr", "Seit wann", "Mit wem", "In welcher Stadt": the question word comes after a preposition.
  const at = prepositions.has(first) && words.length > 1 ? 1 : 0;
  const word = words[at] ?? '';
  const next = words[at + 1] ?? '';
  if (word === 'wie') {
    if (next === 'viel' || next === 'viele') return words[at + 2] === 'uhr' ? 'wann' : 'wie-viel';
    if (next === 'lange') return 'wie-lange';
    if (next === 'oft') return 'wie-oft';
    return next === 'spät' ? 'wann' : 'wie';
  }
  if (word === 'wann') return first === 'seit' ? 'wie-lange' : 'wann';
  const kind = questionWords[word];
  if (kind) return kind;
  if (at === 0 && startsWithVerb(words, generous || /\?\s*$/.test(text))) return 'ja-nein';
  return /\?\s*$/.test(text) ? 'other' : undefined;
}

/** "Ich esse gern Brot": the person first, then the verb. */
const isStatement = (text: string): boolean => {
  const [first = '', second = ''] = sentenceWords(text);
  return (subjects.has(first) && finiteForms.has(second)) || /[^.]\.\s*$/.test(text);
};

/**
 * True if the sentence has the card's word in it: at the start of a word ("Türen"), at its end ("Haustür"),
 * and for longer words also with one slip of the tongue or the keyboard.
 */
export function usesWord(text: string, stems: string[]): boolean {
  const words = plain(spelled(text)).split(' ');
  return stems.map(plain).some((stem) =>
    words.some((word) => word.startsWith(stem) || word.endsWith(stem) || (stem.length >= 5 && (word.includes(stem) || editDistance(word.slice(0, stem.length), stem) <= 1))),
  );
}

/** They open a polite question for something: "Können Sie …?", "Darf ich …?", "Haben Sie …?" */
const askers = new Set('kann kannst können könnt könnte könnten könntest darf dürfen würden würdest hätten haben hast'.split(' '));
/** "Ich möchte …", "Ich hätte gern …", "Ich brauche …" */
const wishes = new Set(['möchte', 'hätte', 'brauche', 'will', 'nehme', 'suche', 'bekomme']);
/** The short form for friends: "Gib mir bitte …", "Mach bitte …" */
const friendly = new Set(
  'gib mach mache bring bringe zeig zeige hilf komm ruf rufe kauf kaufe nimm sag schreib öffne schließ schließe warte geh fahr lies sprich zieh hol hole trink iss rauch rauche leih schick hör sei bleib stell leg setz repariere'.split(' '),
);

/** True if the sentence has one of the forms a request takes at A1. */
export function isRequest(text: string): boolean {
  let words = sentenceWords(text);
  if (words[0] === 'bitte') words = words.slice(1);
  const [first = '', second = ''] = words;
  if (askers.has(first) || friendly.has(first)) return true;
  if (first === 'ich' && wishes.has(second)) return true;
  // "Geben Sie mir …", "Rufst du bitte …", "Gehen wir …": the verb in front and the person after it.
  if (startsWithVerb(words, false)) return true;
  // "Einen Kaffee, bitte."
  return wordsOf(text).includes('bitte') && words.length <= 6 && !hasVerb(words);
}

const reactions = [
  'ja', 'gern', 'gerne', 'natürlich', 'klar', 'sofort', 'moment', 'kein problem', 'hier bitte', 'bitte schön', 'bitte sehr', 'tut mir leid',
  'leider', 'nein', 'entschuldigung', 'okay', 'ok', 'in ordnung', 'danke', 'mache ich', 'das geht',
];
/** True if the sentence has one of the usual words for saying yes or no to a request. */
export const isReaction = (text: string): boolean => {
  const said = ` ${wordsOf(text).join(' ')} `;
  return reactions.some((reaction) => said.includes(` ${reaction} `));
};

/**
 * Looks at one spoken (or typed) turn. `card` is the card the turn has to fit, `startMs` how long it took to start.
 * Speech recognition writes no question marks, so a question is known by its first words.
 */
export function checkTurn(turn: Turn, text: string, card?: { word: string; stems: string[] }, startMs?: number): SpeakFeedback {
  const findings: SpeakFinding[] = [];
  const errorTags: string[] = [];
  const asked = questionKind(text) !== undefined;

  if (turn === 'question') {
    if (questionKind(text, true) !== undefined) findings.push({ kind: 'form', verdict: 'good', turn });
    else {
      const seen = isStatement(text) ? 'statement' : undefined;
      findings.push({ kind: 'form', verdict: 'look', turn, seen });
      if (seen) errorTags.push('speaking.no-question');
    }
  }
  if (turn === 'request') {
    if (isRequest(text)) findings.push({ kind: 'form', verdict: 'good', turn });
    else {
      findings.push({ kind: 'form', verdict: 'look', turn });
      errorTags.push('speaking.no-request');
    }
    const polite = wordsOf(text).includes('bitte');
    findings.push({ kind: 'polite', verdict: polite ? 'good' : 'look' });
    if (!polite) errorTags.push('speaking.no-bitte');
  }
  if (turn === 'answer') {
    // "Wie bitte?" asks to hear it again. Every other question is no answer.
    if (asked && !/^wie bitte\b/i.test(text.trim())) findings.push({ kind: 'form', verdict: 'look', turn, seen: 'question' });
    // A short answer is fine. A whole sentence is worth saying so.
    else if (hasVerb(wordsOf(text))) findings.push({ kind: 'form', verdict: 'good', turn });
  }
  if (turn === 'reaction') {
    // "Ja, gern. Mit Milch?" reacts first and asks then, so the usual words decide.
    if (isReaction(text)) findings.push({ kind: 'form', verdict: 'good', turn });
    else findings.push({ kind: 'form', verdict: 'look', turn, seen: asked ? 'question' : undefined });
  }

  if (card) {
    const used = usesWord(text, card.stems);
    findings.push({ kind: 'word', verdict: used ? 'good' : 'look', word: card.word });
    if (!used) errorTags.push('speaking.word-missing');
  }

  for (const clause of splitClauses(text)) {
    // A spoken question has no question mark. Without one the word-order check would not dare to call it a question.
    const sentence = turn === 'question' && !/[.!?]$/.test(clause) ? `${clause}?` : clause;
    const result = checkWordOrder(sentence);
    if (result.status === 'error' && result.issue) {
      findings.push({ kind: 'order', verdict: 'fix', issue: result.issue, sentence: clause, suggestion: result.suggestion });
      errorTags.push(`order.${result.issue}`);
    }
  }

  if (startMs !== undefined && startMs >= 0 && startMs <= NO_MEASURE_MS) {
    findings.push({ kind: 'start', verdict: startMs <= QUICK_START_MS ? 'good' : 'look', seconds: Math.max(1, Math.round(startMs / 1000)) });
    if (startMs > SLOW_START_MS) errorTags.push('speaking.slow-start');
  }
  return { findings, errorTags: [...new Set(errorTags)] };
}

/**
 * Puts together what speech recognition heard piece by piece. Some phones repeat everything said so far in each new piece,
 * so a piece that starts with all the pieces before it takes their place.
 */
export function joinHeard(pieces: string[]): string {
  return pieces.reduce((all, piece) => {
    const next = piece.trim().replace(/\s+/g, ' ');
    if (next === '') return all;
    if (all === '' || next.toLowerCase().startsWith(all.toLowerCase())) return next;
    return `${all} ${next}`;
  }, '');
}

/** What the partner says back: the first reply made for this kind of question, or else the one that fits any question. */
export function replyTo<T extends { on?: QuestionKind[] }>(question: string, replies: T[]): number {
  const kind = questionKind(question, true);
  const made = kind === undefined || kind === 'other' ? -1 : replies.findIndex((reply) => reply.on?.includes(kind));
  if (made >= 0) return made;
  const any = replies.findIndex((reply) => !reply.on);
  return any >= 0 ? any : replies.length - 1;
}

/** A line of the partner, with the name of its recording. */
export interface PartnerLine extends Said {
  audio: string;
}

/** Everything the partner can say on a card: the replies to your turn, and the partner's own turn. */
export function partnerLines(card: Speaking): { replies: PartnerLine[]; turn: PartnerLine } {
  const replies = card.type === 'speak_question' ? card.replies : [card.reply];
  const turn = card.type === 'speak_question' ? card.partner.question : card.partner.request;
  return {
    replies: replies.map(({ de, meaning }, i) => ({ de, meaning, audio: `${card.id}.r${i}` })),
    turn: { de: turn.de, meaning: turn.meaning, audio: `${card.id}.q` },
  };
}

/** Which of the partner's replies follows what was said. A request has only one. */
export const replyFor = (card: Speaking, said: string): number => (card.type === 'speak_question' ? replyTo(said, card.replies) : 0);

/** What the learner's two turns on a card are, and what they are compared with. */
export function turnsOf(card: Speaking): { turns: [Turn, Turn]; samples: [Said[], Said[]] } {
  return card.type === 'speak_question'
    ? { turns: ['question', 'answer'], samples: [card.questions, card.partner.answers] }
    : { turns: ['request', 'reaction'], samples: [card.requests, card.partner.reactions] };
}
