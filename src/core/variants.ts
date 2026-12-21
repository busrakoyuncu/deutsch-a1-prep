import type { FormExercise, FormField, FormPools, FormSlot, Translated } from '@/content/schema';
import { checkForm } from './form';
import { numberWord } from './german/spoken';
import { months } from './german/text';
import { randomOf } from './shuffle';

/**
 * A form that comes back with other details: other names, dates and numbers, sometimes another sentence.
 * It stays the same exercise, so nothing about progress changes. What may change is written down in the form
 * itself (`vary`), and the content check reads every text that can come out of it.
 */

/** One text for another, wherever it stands as a whole word. */
type Pair = { from: string; to: string };
/** A number inside a longer text. Only the number changes, and it stays digits or a word, as it was. */
type Anchor = { at: string; from: number; to: number };
/** A number in the answers of one field. */
type FieldNumber = { field: string; from: number; to: number };

interface Change {
  pairs: Pair[];
  anchors: Anchor[];
  numbers: FieldNumber[];
  /** Fields that get a new list of right answers. */
  set: Record<string, string[]>;
}

/** What a slot turned into: its changes, and how the explanation names it. */
interface Chosen extends Change {
  said: string;
  word?: string;
}

type Option = { to: string[]; set?: Record<string, string[]> };
type Day = { day: number; month: number; year?: number };
type Random = () => number;

const list = <T>(value: T | T[]): T[] => (Array.isArray(value) ? value : [value]);
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Finds a text only where it is not part of a longer word or number: "Ivanov" is not found in "Ivanova", "1.2." not in "11.2.". */
const whole = (text: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escaped(text)}(?![\\p{L}\\p{N}])`, 'gu');
const has = (text: string, part: string) => whole(part).test(text);
const pick = <T>(items: T[], random: Random): T => items[Math.floor(random() * items.length)]!;
const between = (min: number, max: number, random: Random) => min + Math.floor(random() * (max - min + 1));

const dayOf = (text: string): Day | undefined => {
  const found = /^(\d{1,2})\.(\d{1,2})\.(\d{4})?$/.exec(text);
  if (!found || Number(found[2]) < 1 || Number(found[2]) > 12) return undefined;
  return { day: Number(found[1]), month: Number(found[2]), ...(found[3] ? { year: Number(found[3]) } : {}) };
};
/** "5. März 1994", as the text says it. */
const long = ({ day, month, year }: Day) => `${day}. ${months[month - 1]}${year ? ` ${year}` : ''}`;
/** "5.3.1994", as the form wants it. */
const short = ({ day, month, year }: Day) => `${day}.${month}.${year ?? ''}`;

/** Where a number stands in a text, as digits or as a word, and how another number is written in its place. */
function numberIn(text: string, value: number): { index: number; length: number; write: (other: number) => string } | undefined {
  const digits = new RegExp(`(?<!\\d)${value}(?!\\d)`).exec(text);
  if (digits) return { index: digits.index, length: digits[0].length, write: String };
  const word = new RegExp(`(?<!\\p{L})${numberWord(value)}(?!\\p{L})`, 'iu').exec(text);
  if (!word) return undefined;
  const capital = word[0][0] !== word[0][0]!.toLowerCase();
  return { index: word.index, length: word[0].length, write: (other) => (capital ? numberWord(other).replace(/^./u, (letter) => letter.toUpperCase()) : numberWord(other)) };
}

/** The texts a swap slot names, and what may stand in their place. A pool gives one column for each text; `null` leaves a column out. */
function swapOf(slot: Extract<FormSlot, { swap: unknown }>, pools: FormPools): { from: string[]; options: Option[] } {
  const named = list(slot.swap);
  const columns = named.flatMap((text, column) => (text === null ? [] : [column]));
  const from = columns.map((column) => named[column]!);
  const options: Option[] = slot.from
    ? (pools[slot.from] ?? []).map((entry) => ({ to: columns.map((column) => list(entry)[column] ?? '') }))
    : (slot.with ?? []).map((entry) => (typeof entry === 'string' || Array.isArray(entry) ? { to: list(entry) } : { to: list(entry.to), ...(entry.set && { set: entry.set }) }));
  return { from, options: options.filter((option) => option.to.join('\n') !== from.join('\n')) };
}

/** The new texts of an option: what it brings into the form that was not there before. */
const brought = (from: string[], option: Option) => option.to.filter((text, i) => text !== from[i]);

/**
 * What a slot may really turn into. A name or a town from a pool is left out when the text has it already,
 * and nothing is brought into one form twice.
 */
const usable = (form: FormExercise, slot: Extract<FormSlot, { swap: unknown }>, from: string[], options: Option[], taken: ReadonlySet<string> = new Set()) =>
  options.filter((option) => option.to.length === from.length && brought(from, option).every((text) => text !== '' && !taken.has(text) && !(slot.from && has(form.situation, text))));

const kept = (said: string): Chosen => ({ pairs: [], anchors: [], numbers: [], set: {}, said });

function swapped(from: string[], option: Option | undefined): Chosen {
  if (!option) return kept(from[0]!);
  return { ...kept(option.to[0]!), pairs: from.map((text, i) => ({ from: text, to: option.to[i]! })), set: option.set ?? {} };
}

const datesOf = (slot: Extract<FormSlot, { date: unknown }>) => list(slot.date).flatMap((text) => dayOf(text) ?? []);

/** Moves all dates of the slot by the same number of days, into the same new month, and never past the 28th. A slot can keep its day or its month. */
function dated(slot: Extract<FormSlot, { date: unknown }>, random: Random): Chosen {
  const dates = datesOf(slot);
  const first = dates.reduce((a, b) => (a.day <= b.day ? a : b));
  const span = Math.max(...dates.map((date) => date.day)) - first.day;
  for (let tries = 0; tries < 20; tries += 1) {
    const month = slot.month === false ? first.month : between(1, 12, random);
    const shift = slot.day === false ? 0 : between(1, 28 - span, random) - first.day;
    const years = slot.years ? between(-slot.years, slot.years, random) : 0;
    if (shift === 0 && month === first.month) continue;
    const moved = dates.map((date): Day => ({ day: date.day + shift, month, ...(date.year ? { year: date.year + years } : {}) }));
    return { ...kept(long(moved[dates.indexOf(first)]!)), pairs: dates.flatMap((date, i) => [{ from: long(date), to: long(moved[i]!) }, { from: short(date), to: short(moved[i]!) }]) };
  }
  return kept(long(first));
}

const valuesOf = (slot: Extract<FormSlot, { count: unknown }>) => {
  const values: number[] = [];
  for (let value = slot.min; value <= slot.max; value += slot.step ?? 1) if (value !== slot.count) values.push(value);
  return values;
};

function counted(slot: Extract<FormSlot, { count: unknown }>, value: number | undefined): Chosen {
  if (value === undefined) return { ...kept(String(slot.count)), word: numberWord(slot.count) };
  return {
    ...kept(String(value)),
    word: numberWord(value),
    anchors: slot.at.map((at) => ({ at, from: slot.count, to: value })),
    numbers: Object.entries(slot.fields ?? {}).map(([field, more]) => ({ field, from: slot.count + more, to: value + more })),
  };
}

function phoned(phone: string, random: Random): Chosen {
  const [area = '', rest = ''] = phone.split(' ');
  for (let tries = 0; tries < 20; tries += 1) {
    const digits = [...rest].map((_, i) => between(i === 0 ? 1 : 0, 9, random)).join('');
    if (digits !== rest) return { ...kept(`${area} ${digits}`), pairs: [{ from: rest, to: digits }] };
  }
  return kept(phone);
}

/** Rewrites one text. Everything is looked for in the text as it was, so no change can touch what another one wrote. */
function rewrite(text: string, change: Change, field?: string): string {
  const edits: { start: number; end: number; text: string }[] = [];
  for (const pair of change.pairs) for (const match of text.matchAll(whole(pair.from))) edits.push({ start: match.index, end: match.index + pair.from.length, text: pair.to });
  for (const anchor of change.anchors) {
    const inside = numberIn(anchor.at, anchor.from);
    if (!inside) continue;
    for (const match of text.matchAll(whole(anchor.at))) edits.push({ start: match.index + inside.index, end: match.index + inside.index + inside.length, text: inside.write(anchor.to) });
  }
  for (const number of change.numbers) {
    if (number.field !== field) continue;
    for (const match of text.matchAll(new RegExp(`(?<!\\d)${number.from}(?!\\d)`, 'g'))) edits.push({ start: match.index, end: match.index + match[0].length, text: String(number.to) });
    for (const match of text.matchAll(new RegExp(`(?<!\\p{L})${numberWord(number.from)}(?!\\p{L})`, 'giu'))) edits.push({ start: match.index, end: match.index + match[0].length, text: numberWord(number.to) });
  }
  // The longest first: a whole sentence wins over a word in it.
  const fitting: typeof edits = [];
  for (const edit of edits.sort((a, b) => b.end - b.start - (a.end - a.start))) if (fitting.every((other) => edit.end <= other.start || edit.start >= other.end)) fitting.push(edit);
  return fitting.sort((a, b) => b.start - a.start).reduce((result, edit) => result.slice(0, edit.start) + edit.text + result.slice(edit.end), text);
}

const answersOf = (field: FormField) => field.accepted ?? (field.given === undefined ? [] : [field.given]);

/** Puts the new details into the sentence that explains the form: `{id}` is a slot, `{id:wort}` its number as a German word, `{=field}` a field's answer. */
function filled(text: string, slots: FormSlot[], chosen: Chosen[], fields: FormField[]): string {
  return text.replace(/\{(=?)([a-z][a-z0-9-]*)(:wort)?\}/g, (all, isField: string, name: string, asWord: string | undefined) => {
    if (isField) return answersOf(fields.find((field) => field.id === name) ?? ({} as FormField))[0] ?? all;
    const slot = chosen[slots.findIndex((one) => one.id === name)];
    return (asWord ? slot?.word : slot?.said) ?? all;
  });
}

function changed(form: FormExercise, chosen: Chosen[]): FormExercise {
  const slots = form.vary?.slots ?? [];
  const change: Change = {
    pairs: chosen.flatMap((one) => one.pairs),
    anchors: chosen.flatMap((one) => one.anchors),
    numbers: chosen.flatMap((one) => one.numbers),
    set: Object.assign({}, ...chosen.map((one) => one.set)) as Record<string, string[]>,
  };
  const fields = form.fields.map((field): FormField => ({
    ...field,
    ...(field.given !== undefined && { given: rewrite(field.given, change, field.id) }),
    ...(field.accepted && { accepted: change.set[field.id] ?? [...new Set(field.accepted.map((answer) => rewrite(answer, change, field.id)))] }),
    ...(field.evidence !== undefined && { evidence: rewrite(field.evidence, change) }),
  }));
  const said = form.vary?.explanation;
  const explanation = said ? (Object.fromEntries(Object.entries(said).map(([language, text]) => [language, filled(text, slots, chosen, fields)])) as Translated) : form.explanation;
  return { ...form, situation: rewrite(form.situation, change), fields, explanation };
}

/** No answer may also count as right in another field, and every answer must still be found in the text. */
function isSound(form: FormExercise): boolean {
  const open = form.fields.filter((field) => field.accepted);
  for (const field of open.filter((one) => one.kind !== 'choice')) {
    for (const answer of open.filter((other) => other !== field).flatMap((other) => other.accepted ?? [])) {
      if (checkForm(form, { [field.id]: answer }).find((result) => result.fieldId === field.id)?.correct) return false;
    }
  }
  return open.every((field) => field.evidence === undefined || form.situation.includes(field.evidence));
}

function chosenFor(form: FormExercise, pools: FormPools, random: Random): Chosen[] {
  const taken = new Set<string>();
  return (form.vary?.slots ?? []).map((slot): Chosen => {
    if ('swap' in slot) {
      const { from, options } = swapOf(slot, pools);
      // The text as it stands is one of the choices, so a slot with two sentences does not always show the other one.
      const option = pick<Option | undefined>([undefined, ...usable(form, slot, from, options, taken)], random);
      for (const text of option ? brought(from, option) : []) taken.add(text);
      return swapped(from, option);
    }
    if ('date' in slot) return dated(slot, random);
    if ('count' in slot) return counted(slot, pick<number | undefined>(valuesOf(slot).length > 0 ? valuesOf(slot) : [undefined], random));
    return phoned(slot.phone, random);
  });
}

/** How many answers of a changed form are not what they were in the form as written. */
export function answersChanged(form: FormExercise, variant: FormExercise): number {
  return form.fields.filter((field, i) => field.accepted && field.accepted.join('\n') !== variant.fields[i]?.accepted?.join('\n')).length;
}

/**
 * The form as it is shown the nth time it comes back. 0 is the form as it was written.
 * The same number always gives the same text, so a round that was left can be continued.
 * At least two answers are new wherever the form allows it, so that it has to be read again.
 */
export function variantOf(form: FormExercise, n: number, pools: FormPools): FormExercise {
  if (n <= 0 || !form.vary) return form;
  let other: FormExercise | undefined;
  for (let tries = 0; tries < 20; tries += 1) {
    const variant = changed(form, chosenFor(form, pools, randomOf(`${form.id} ${n} ${tries}`)));
    const enough = answersChanged(form, variant) >= 2;
    // One text with fewer new answers is kept in case nothing better turns up. A second one is not looked at.
    if (variant.situation === form.situation || (!enough && other) || !isSound(variant)) continue;
    if (enough) return variant;
    other = variant;
  }
  return other ?? form;
}

/**
 * Every single change a form allows, each on its own: every option of every swap, the smallest and the largest number, a date, a phone number.
 * For the content check, which reads them all.
 */
export function singleChanges(form: FormExercise, pools: FormPools): { what: string; form: FormExercise }[] {
  const slots = form.vary?.slots ?? [];
  const random = randomOf(form.id);
  const original = (slot: FormSlot): Chosen =>
    'swap' in slot ? swapped(swapOf(slot, pools).from, undefined) : 'date' in slot ? kept(long(datesOf(slot)[0]!)) : 'count' in slot ? counted(slot, undefined) : kept(slot.phone);
  const only = (index: number, one: Chosen) => changed(form, slots.map((slot, i) => (i === index ? one : original(slot))));
  return slots.flatMap((slot, index) => {
    if ('swap' in slot) {
      const { from, options } = swapOf(slot, pools);
      return usable(form, slot, from, options).map((option) => ({ what: `"${from[0]}" → "${option.to[0]}"`, form: only(index, swapped(from, option)) }));
    }
    if ('date' in slot) return [0, 1, 2].map(() => dated(slot, random)).map((one) => ({ what: `date → ${one.said}`, form: only(index, one) }));
    if ('count' in slot) return [...new Set([valuesOf(slot)[0], valuesOf(slot).at(-1)])].flatMap((value) => (value === undefined ? [] : [{ what: `${slot.count} → ${value}`, form: only(index, counted(slot, value)) }]));
    const one = phoned(slot.phone, random);
    return [{ what: `phone → ${one.said}`, form: only(index, one) }];
  });
}

/** What is wrong with the way a form says it may change. Empty when all is well. */
export function variantProblems(form: FormExercise, pools: FormPools): string[] {
  if (!form.vary) return [];
  const problems: string[] = [];
  const { slots } = form.vary;
  const texts = [form.situation, ...form.fields.flatMap((field) => [...answersOf(field), field.evidence ?? ''])];
  const stands = (part: string) => texts.some((text) => has(text, part));
  const fieldOf = (id: string) => form.fields.find((field) => field.id === id);
  const ids = slots.flatMap((slot) => slot.id ?? []);
  if (new Set(ids).size !== ids.length) problems.push('two slots have the same id');

  /** Every text a slot looks for, to see that no slot reaches into another one. */
  const sought: { slot: number; text: string; pair: boolean }[] = [];
  /** Everything that changes, as the explanation might say it. */
  const moving: string[] = [];

  for (const [index, slot] of slots.entries()) {
    if ('swap' in slot) {
      if (slot.from && !pools[slot.from]) { problems.push(`there is no pool "${slot.from}"`); continue; }
      const { from, options } = swapOf(slot, pools);
      for (const text of from) {
        if (!stands(text)) problems.push(`"${text}" is not in the form`);
        sought.push({ slot: index, text, pair: true });
        moving.push(text);
      }
      for (const option of options) {
        if (option.to.length !== from.length || option.to.includes('')) problems.push(`"${option.to.join('", "')}" does not give a text for each of "${from.join('", "')}"`);
        for (const [id, answers] of Object.entries(option.set ?? {})) {
          const field = fieldOf(id);
          if (!field?.accepted) problems.push(`"${option.to[0]}" sets the field "${id}", which is not a field to fill in`);
          else if (field.kind === 'choice' && answers.some((answer) => !field.options?.includes(answer))) problems.push(`"${option.to[0]}" sets "${id}" to an answer that is not an option`);
        }
      }
      if (usable(form, slot, from, options).length === 0) problems.push(`"${from[0]}" has nothing to change into`);
    } else if ('date' in slot) {
      const dates = datesOf(slot);
      if (dates.length !== list(slot.date).length) { problems.push(`"${list(slot.date).join('", "')}" is not a date like 5.3.1994 or 1.2.`); continue; }
      if (new Set(dates.map((date) => date.month)).size > 1) problems.push('dates that move together must be in the same month');
      if (slot.day === false && slot.month === false && !slot.years) problems.push('a date that keeps its day and its month has nothing to change into');
      if (Math.max(...dates.map((date) => date.day)) - Math.min(...dates.map((date) => date.day)) > 20) problems.push('dates that move together are too far apart');
      for (const date of dates) {
        if (!stands(long(date)) && !stands(short(date))) problems.push(`the date ${short(date)} is not in the form`);
        sought.push({ slot: index, text: long(date), pair: true }, { slot: index, text: short(date), pair: true });
        moving.push(long(date), short(date));
      }
    } else if ('count' in slot) {
      if (slot.count < slot.min || slot.count > slot.max || (slot.count - slot.min) % (slot.step ?? 1) !== 0) problems.push(`${slot.count} is not one of the numbers from ${slot.min} to ${slot.max}`);
      if (valuesOf(slot).length === 0) problems.push(`${slot.count} has nothing to change into`);
      for (const at of slot.at) {
        if (!stands(at)) problems.push(`"${at}" is not in the form`);
        if (!numberIn(at, slot.count)) problems.push(`"${at}" does not have the number ${slot.count} in it`);
        sought.push({ slot: index, text: at, pair: false });
        moving.push(at);
      }
      moving.push(String(slot.count));
      for (const [id, more] of Object.entries(slot.fields ?? {})) {
        const answers = answersOf(fieldOf(id) ?? ({} as FormField));
        if (!answers.some((answer) => numberIn(answer, slot.count + more))) problems.push(`the field "${id}" does not have the number ${slot.count + more}`);
        moving.push(String(slot.count + more));
      }
    } else {
      if (!has(form.situation, slot.phone)) problems.push(`the phone number ${slot.phone} is not in the text`);
      sought.push({ slot: index, text: slot.phone.split(' ')[1] ?? '', pair: true });
      moving.push(slot.phone);
    }
  }

  // A text that is swapped as a whole keeps everything inside it, so nothing else may change in there.
  for (const outer of sought.filter((one) => one.pair)) {
    for (const inner of sought) if (inner.slot !== outer.slot && has(outer.text, inner.text)) problems.push(`"${outer.text}" has "${inner.text}" in it, which changes on its own`);
  }
  // A name that is part of a longer word would stay behind: "Köln" in "Kölner".
  for (const { text } of sought.filter((one) => one.pair && /^\p{L}+$/u.test(one.text))) {
    const longer = (form.situation.match(/\p{L}+/gu) ?? []).filter((word) => word !== text && word.includes(text) && !sought.some((one) => one.text === word));
    if (longer.length > 0) problems.push(`"${text}" is also part of "${longer[0]}" in the text`);
  }

  const said = form.vary.explanation;
  if (said) {
    for (const text of Object.values(said)) {
      for (const [all, isField, name] of text.matchAll(/\{(=?)([^}]*)\}/g)) {
        const [id = ''] = (name ?? '').split(':');
        if (isField ? answersOf(fieldOf(id) ?? ({} as FormField)).length === 0 : !ids.includes(id)) problems.push(`the explanation names ${all}, which is not there`);
      }
    }
  } else {
    // Without a sentence of its own, a changed form is explained in the words of the first one. They must not name what changes.
    for (const text of Object.values(form.explanation)) for (const part of moving) if (has(text, part)) problems.push(`the explanation names "${part}", which changes. Give "vary" an explanation of its own`);
  }
  return [...new Set(problems)];
}
