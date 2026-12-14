import { finiteForms, infinitives, modals } from './verbs';

export type OrderIssue = 'verb-second' | 'question-order' | 'infinitive-end';

export interface OrderResult {
  status: 'ok' | 'error' | 'unsure';
  issue?: OrderIssue;
  /** The two words that should change places, or the infinitive that belongs at the end. */
  words?: [string, string];
  suggestion?: string;
}

const ok: OrderResult = { status: 'ok' };
const unsure: OrderResult = { status: 'unsure' };

const pronouns = new Set(['ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr', 'man']);
/** After a preposition these are objects ("für sie", "mit ihr"), not subjects. */
const objectLike = new Set(['sie', 'es', 'ihr']);
const questionWords = new Set(['wer', 'was', 'wo', 'wohin', 'woher', 'wann', 'wie', 'warum', 'welche', 'welcher', 'welches', 'welchen', 'wen', 'wem', 'wieso']);
const prepositions = new Set(
  'am im in an auf um nach vor mit von vom bis seit für ab zu zum zur bei beim aus ohne gegen über unter neben zwischen ins ans'.split(' '),
);
const adverbs = new Set(
  'heute morgen gestern übermorgen jetzt dann danach später leider hier dort da natürlich vielleicht zuerst manchmal oft immer abends morgens mittags nachmittags vormittags montags dienstags mittwochs donnerstags freitags samstags sonntags nächste nächsten nächstes diese dieses diesen jeden jede letzte letztes letzten deshalb gern gerne auch nicht bald endlich normalerweise'.split(
    ' ',
  ),
);
/** Adverbs that may stand wrongly between subject and verb: "Ich heute komme". */
const betweenSubjectAndVerb = new Set('heute morgen jetzt leider gern gerne auch nicht immer oft manchmal bald'.split(' '));
const subordinators = new Set('weil dass wenn ob als damit obwohl bevor nachdem'.split(' '));
const openers = new Set(['und', 'oder', 'aber', 'denn', 'ja', 'nein', 'ok', 'okay', 'danke', 'bitte', 'hallo', 'also', 'hi']);
const closingWords = new Set('und oder aber denn sondern weil dass wenn'.split(' '));

interface Token {
  raw: string;
  word: string;
}

const tokenize = (text: string): Token[] =>
  text
    .split(/\s+/)
    .map((raw) => ({ raw, word: raw.toLowerCase().replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, '') }))
    .filter((token) => token.word !== '');

/** German nouns are capitalised, so "Essen" inside a sentence is not the verb "essen". */
const isVerb = (token: Token | undefined, index: number): boolean =>
  token !== undefined && finiteForms.has(token.word) && (index === 0 || !/^\p{Lu}/u.test(token.raw));

const endsClause = (token: Token) => /[,;:.!?]$/.test(token.raw);

function swap(tokens: Token[], from: number, to: number): string {
  const words = tokens.map((token) => token.raw);
  const [moved] = words.splice(from, 1);
  words.splice(to, 0, moved!);
  return words.join(' ');
}

/**
 * Looks for the word-order mistakes that cost points at A1.
 * It answers "unsure" whenever the sentence does not match a pattern it knows, so correct German is not marked wrong.
 */
export function checkWordOrder(sentence: string): OrderResult {
  let tokens = tokenize(sentence);
  while (tokens.length > 1 && (openers.has(tokens[0]!.word) || (endsClause(tokens[0]!) && !finiteForms.has(tokens[0]!.word)))) tokens = tokens.slice(1);
  const first = tokens[0];
  const second = tokens[1];
  if (!first || !second || tokens.length < 3) return unsure;
  if (subordinators.has(first.word)) return unsure;

  if (questionWords.has(first.word)) return checkQuestion(tokens);
  if (isVerb(first, 0)) return checkInfinitive(tokens, 0);

  if (pronouns.has(first.word)) {
    if (isVerb(second, 1)) return checkInfinitive(tokens, 1);
    if (betweenSubjectAndVerb.has(second.word) && isVerb(tokens[2], 2)) {
      return { status: 'error', issue: 'verb-second', words: [second.raw, tokens[2]!.raw], suggestion: swap(tokens, 2, 1) };
    }
    return unsure;
  }

  if (prepositions.has(first.word) || adverbs.has(first.word)) {
    const limit = Math.min(tokens.length, 7);
    for (let i = 1; i < limit; i++) {
      const token = tokens[i]!;
      if (isVerb(token, i)) return checkInfinitive(tokens, i);
      const afterPreposition = prepositions.has(tokens[i - 1]!.word);
      if (pronouns.has(token.word) && !(afterPreposition && objectLike.has(token.word))) {
        const verbAt = [i + 1, i + 2].find((at) => isVerb(tokens[at], at));
        if (verbAt !== undefined) {
          return { status: 'error', issue: 'verb-second', words: [token.raw, tokens[verbAt]!.raw], suggestion: swap(tokens, verbAt, i) };
        }
        return unsure;
      }
      if (endsClause(token)) return unsure;
    }
  }
  return unsure;
}

function checkQuestion(tokens: Token[]): OrderResult {
  const limit = Math.min(tokens.length, 5);
  for (let i = 1; i < limit; i++) {
    const token = tokens[i]!;
    if (isVerb(token, i)) return checkInfinitive(tokens, i);
    if (pronouns.has(token.word)) {
      const verbAt = [i + 1, i + 2].find((at) => isVerb(tokens[at], at)) ?? (isVerb(tokens.at(-1), tokens.length - 1) ? tokens.length - 1 : undefined);
      if (verbAt === undefined) return unsure;
      return { status: 'error', issue: 'question-order', words: [token.raw, tokens[verbAt]!.raw], suggestion: swap(tokens, verbAt, i) };
    }
  }
  return unsure;
}

/** "Ich möchte kaufen ein Auto": after a modal verb the infinitive goes to the end. */
function checkInfinitive(tokens: Token[], verbIndex: number): OrderResult {
  if (!modals.has(tokens[verbIndex]!.word)) return ok;
  for (let i = verbIndex + 1; i < tokens.length - 1; i++) {
    const token = tokens[i]!;
    if (endsClause(token) || closingWords.has(token.word)) return ok;
    if (infinitives.has(token.word) && !/^\p{Lu}/u.test(token.raw)) {
      const clauseEnd = tokens.findIndex((t, at) => at > i && (endsClause(t) || closingWords.has(tokens[at + 1]?.word ?? '')));
      const end = clauseEnd === -1 ? tokens.length - 1 : clauseEnd;
      const rest = tokens.slice(i + 1, end + 1);
      if (closingWords.has(rest[0]?.word ?? '') || rest.every((t) => infinitives.has(t.word))) return ok;
      return { status: 'error', issue: 'infinitive-end', words: [token.raw, tokens[end]!.raw] };
    }
  }
  return ok;
}

/** Splits a message into main clauses. Line breaks count as sentence ends because learners often forget the full stop. */
export function splitClauses(text: string): string[] {
  return text
    .split(/\n+|(?<=[.!?])\s+(?=\p{Lu})/u)
    .flatMap((sentence) => sentence.split(/,\s*(?=(?:und|aber|oder|denn)\s)/i))
    .map((clause) => clause.trim())
    .filter((clause) => clause !== '');
}
