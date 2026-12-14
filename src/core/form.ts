import type { FormExercise, FormField } from '@/content/schema';
import { isSwapped, parseGermanDate, sameDate } from './german/dates';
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

export const openFields = (form: FormExercise): FormField[] => form.fields.filter((field) => field.accepted);

const digits = (value: string) => value.replace(/\D/g, '');
const closedWords = [...weekdays, ...months].map(normalize);

/** Spelling is forgiven only while the answer is closer to the right word than to any other plausible one. */
function matchesText(input: string, accepted: string[], distractors: string[]): 'exact' | 'spelling' | false {
  const typed = normalize(input);
  const targets = accepted.map(normalize);
  if (targets.includes(typed)) return 'exact';
  if (accepted.map(normalizeLoose).includes(normalizeLoose(input))) return 'spelling';
  // Numbers inside a text answer, such as a street with house number, must be right.
  if (!targets.some((target) => digits(target) === digits(typed))) return false;
  if (distractors.includes(typed) || closedWords.includes(typed)) return false;

  const distanceTo = (words: string[]) => Math.min(Infinity, ...words.map((word) => editDistance(typed, word)));
  const best = distanceTo(targets);
  const longest = Math.max(...targets.map((target) => target.length));
  const allowed = longest < 4 ? 0 : Math.min(3, Math.floor(longest / 3));
  const others = [...distractors, ...closedWords].filter((word) => !targets.includes(word));
  return best <= allowed && best < distanceTo(others) ? 'spelling' : false;
}

function matchField(field: FormField, input: string, distractors: string[]): { ok: boolean; spelling: boolean; tag?: FieldTag } {
  const accepted = field.accepted ?? [];
  if (field.kind === 'choice') return { ok: accepted.includes(input), spelling: false, tag: 'form.wrong-info' };

  if (field.kind === 'date') {
    const typed = parseGermanDate(input);
    const targets = accepted.map(parseGermanDate).filter((date) => date !== undefined);
    if (typed && targets.some((target) => sameDate(typed, target))) return { ok: true, spelling: false };
    if (typed && targets.some((target) => isSwapped(typed, target))) return { ok: false, spelling: false, tag: 'form.date-order' };
    return { ok: false, spelling: false, tag: typed || /\d/.test(input) ? 'form.number' : 'form.wrong-info' };
  }

  if (field.kind === 'number') {
    const typed = digits(input);
    if (typed !== '' && accepted.some((value) => digits(value) === typed)) return { ok: true, spelling: false };
    if (typed === '') {
      const words = matchesText(input, accepted, distractors);
      return { ok: words !== false, spelling: words === 'spelling', tag: 'form.wrong-info' };
    }
    return { ok: false, spelling: false, tag: 'form.number' };
  }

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
