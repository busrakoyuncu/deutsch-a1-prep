import type { FormExercise, FormField } from '@/content/schema';
import { findGermanDate, isSwapped, parseGermanDate, sameDate } from './german/dates';
import { numberOf } from './german/numbers';
import { editDistance, months, normalize, normalizeLoose, weekdays } from './german/text';

export type FieldTag = 'form.empty' | 'form.wrong-field' | 'form.number' | 'form.date-order' | 'form.wrong-info';

export interface FieldResult {
  fieldId: string;
  correct: boolean;
  /** Correct, but not spelled like the model answer. Costs nothing in the exam. */
  spelling: boolean;
  tag?: FieldTag;
  /** For `form.wrong-field`: the field this answer belongs to. */
  belongsTo?: string;
}

type Match = { ok: boolean; spelling: boolean; tag?: FieldTag };

export const openFields = (form: FormExercise): FormField[] => form.fields.filter((field) => field.accepted);

const closedWords = [...weekdays, ...months].map(normalize);
const defined = <T>(value: T | undefined): value is T => value !== undefined;

/**
 * The numbers in an answer as they are meant. Digits that belong together may be set apart by spaces, slashes, hyphens
 * or brackets, as in a phone number. A point, comma or colon between digits stays: 4,5 is not 45, and 20:15 is not 2015.
 */
function numbersIn(value: string): string[] {
  const text = value.toLowerCase()
    // +49 151 … and 0049 151 … are 0151 …
    .replace(/(?:\+|\b00)49[\s/()-]*0?/g, '0')
    // 45,00 and 45,- are 45.
    .replace(/(\d)\s*[.,]\s*(?:00|-|–)(?!\d)/g, '$1')
    // 16:30 and 16 Uhr 30 are 16.30.
    .replace(/(\d)\s*(?::|uhr)\s*(\d)/g, '$1.$2');
  return (text.match(/\d(?:[\d\s/().,-]*\d)?/g) ?? []).map((run) => run.replace(/[\s/()-]/g, '').replace(/,/g, '.'));
}

/** The numbers inside a text answer. A letter that hangs on a number belongs to it: house number 24a is not 24. */
const numbersInText = (normalized: string) => (normalized.match(/\d+(?:[a-z](?![a-z]))?/g) ?? []).join(' ');

/** How many slips a word may have and still be the same word. Short words have to be exact. */
const allowance = (word: string) => (word.length < 4 ? 0 : Math.min(3, Math.floor(word.length / 3)));

/** First letters that learners mix up because they sound alike. Any other first letter makes it another word: Tisch is not Fisch. */
const alike = ['ck', 'fv', 'vw', 'jy', 'sz', 'iy'];
function sameStart(typed: string, target: string): boolean {
  const [a = '', b = ''] = [typed[0], target[0]];
  if (a === b || alike.includes([a, b].sort().join(''))) return true;
  // A silent or missing "h" at the start: Amburg, Hanna.
  return (b === 'h' && a === target[1]) || (a === 'h' && b === typed[1]);
}

/** One word against the word it should be. A slip is forgiven while the word stays closer to the right one than to any other word on the sheet. */
function sameWord(typed: string, target: string, others: string[]): boolean {
  if (typed === target) return true;
  // A number stays a number: no slip turns 24 into 42, or "zwei" into "drei".
  if (/\d/.test(typed + target) || numberOf(typed) !== numberOf(target)) return false;
  if (!sameStart(typed, target)) return false;
  const distance = editDistance(typed, target);
  return distance <= allowance(target) && others.every((word) => word === target || distance < editDistance(typed, word));
}

/**
 * Spelling is forgiven word by word, and each answer the file lists is looked at on its own.
 * The same words in another order are the same answer, and so are words written together or apart.
 */
function matchesText(input: string, accepted: string[], distractors: string[]): 'exact' | 'spelling' | false {
  const match = matchesWords(input, accepted, distractors);
  if (match !== false) return match;
  // The answer with the words around it, as the text has it: "in Damaskus" for Damaskus, "Frau Saleh" for Saleh, "Lindenstraße Nr. 24" for Lindenstraße 24.
  const bare = input.replace(smallWordInFront, '').replace(titleInFront, '').replace(numberSign, '');
  return bare !== input && matchesWords(bare, accepted, distractors) !== false ? 'spelling' : false;
}

/** A preposition, with or without an article, that a learner copies from the text together with the answer. */
const smallWordInFront = /^(?:in|im|aus|bei|von|vom|am|um|ab|nach|zu|zum|zur)(?:\s+(?:der|die|das|dem|den))?\s+(?=\S)/i;
/** "Herr" or "Frau" in front of a name. */
const titleInFront = /^(?:herrn?|frau|hr\.?|fr\.?|familie)\s+(?=\S)/i;
/** "Nr." or "Nummer" in front of a number. */
const numberSign = /\b(?:nr\.?|nummer)\s*(?=\d)/gi;

function matchesWords(input: string, accepted: string[], distractors: string[]): 'exact' | 'spelling' | false {
  const typed = normalize(input);
  const targets = accepted.map(normalize);
  if (targets.includes(typed)) return 'exact';
  if (accepted.map(normalizeLoose).includes(normalizeLoose(input))) return 'spelling';
  if (distractors.includes(typed) || closedWords.includes(typed)) return false;

  const words = typed.split(' ');
  const others = [...new Set([...closedWords, ...distractors.flatMap((answer) => answer.split(' '))])];
  let match: 'exact' | 'spelling' | false = false;
  for (const target of targets) {
    // Numbers inside a text answer, such as a street with house number, must be right.
    if (numbersInText(target) !== numbersInText(typed)) continue;
    const wanted = target.split(' ');
    if ([...words].sort().join(' ') === [...wanted].sort().join(' ')) return 'exact';
    const together = words.join('') === wanted.join('');
    if (together || (words.length === wanted.length && words.every((word, i) => sameWord(word, wanted[i]!, others)))) match = 'spelling';
  }
  return match;
}

/** A number is right as digits or as a word, with a unit or without. Spelling is not forgiven: the number must be clear. */
function matchNumber(input: string, accepted: string[]): Match {
  const typed = numbersIn(input);
  if (typed.length > 0) {
    const ok = accepted.map(numbersIn).some((wanted) => wanted.length > 0 && wanted.join(' ') === typed.join(' '));
    return { ok, spelling: false, tag: 'form.number' };
  }
  if (accepted.map(normalize).includes(normalize(input))) return { ok: true, spelling: false };
  if (accepted.map(normalizeLoose).includes(normalizeLoose(input))) return { ok: true, spelling: true };

  // "vier Personen" for 4, "im dritten Stock" for 3: every number that is named has to be the right one.
  const valuesOf = (text: string) => normalize(text).split(' ').map((word) => (/^\d+$/.test(word) ? Number(word) : numberOf(word))).filter(defined);
  const wanted = new Set(accepted.filter((answer) => !/[.,:]/.test(answer.trim())).flatMap(valuesOf));
  const named = valuesOf(input);
  return { ok: named.length > 0 && named.every((value) => wanted.has(value)), spelling: false, tag: 'form.wrong-info' };
}

function matchField(field: FormField, input: string, distractors: string[]): Match {
  const accepted = field.accepted ?? [];
  if (field.kind === 'choice') return { ok: accepted.includes(input), spelling: false, tag: 'form.wrong-info' };

  if (field.kind === 'date') {
    const typed = findGermanDate(input);
    const targets = accepted.map(parseGermanDate).filter(defined);
    if (typed && targets.some((target) => sameDate(typed, target))) return { ok: true, spelling: false };
    if (typed && targets.some((target) => isSwapped(typed, target))) return { ok: false, spelling: false, tag: 'form.date-order' };
    return { ok: false, spelling: false, tag: typed || /\d/.test(input) ? 'form.number' : 'form.wrong-info' };
  }

  if (field.kind === 'number') return matchNumber(input, accepted);

  const match = matchesText(input, accepted, distractors);
  return { ok: match !== false, spelling: match === 'spelling', tag: 'form.wrong-info' };
}

/** Marks a form like the exam does: one point per field, spelling forgiven, numbers strict. */
export function checkForm(form: FormExercise, responses: Record<string, string>): FieldResult[] {
  const fields = openFields(form);
  const situationWords = [...new Set(normalize(form.situation).split(' ').filter((word) => word.length > 2))];

  return fields.map((field): FieldResult => {
    const input = (responses[field.id] ?? '').trim();
    if (input === '') return { fieldId: field.id, correct: false, spelling: false, tag: 'form.empty' };

    const own = (field.accepted ?? []).map(normalize);
    const otherAnswers = form.fields
      .filter((other) => other.id !== field.id)
      .flatMap((other) => other.accepted ?? (other.given ? [other.given] : []))
      .map(normalize)
      .filter((answer) => !own.includes(answer));
    const ownWords = new Set(own.flatMap((answer) => answer.split(' ')));
    const distractors = [...otherAnswers, ...situationWords.filter((word) => !ownWords.has(word))];

    const result = matchField(field, input, distractors);
    if (result.ok) return { fieldId: field.id, correct: true, spelling: result.spelling };

    const owner = form.fields.find((other) => {
      if (other.id === field.id || other.kind === 'choice') return false;
      const answers = other.accepted ?? (other.given ? [other.given] : []);
      if (answers.length === 0) return false;
      if (answers.map(normalize).includes(normalize(input))) return true;
      return other.accepted ? matchField(other, input, own).ok : false;
    });
    if (owner) return { fieldId: field.id, correct: false, spelling: false, tag: 'form.wrong-field', belongsTo: owner.id };
    return { fieldId: field.id, correct: false, spelling: false, tag: result.tag };
  });
}
