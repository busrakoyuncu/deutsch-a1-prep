import { editDistance, months, normalize, normalizeLoose } from './text';

export interface GermanDate {
  day: number;
  month: number;
  year?: number;
  /** The year was written with two digits, so its century is a guess. */
  shortYear?: boolean;
}

function monthFromName(word: string): number | undefined {
  const key = normalize(word);
  if (key.length < 3) return undefined;
  const names = months.map(normalize);
  // "Mär" and "Mar" are both March: a short form may be written without its umlaut.
  const short = (name: string, i: number) => key.length === 3 && (name.startsWith(key) || normalizeLoose(months[i]!).startsWith(key));
  const exact = names.findIndex((name, i) => name === key || short(name, i));
  if (exact >= 0) return exact + 1;
  const close = names.findIndex((name) => name.length > 4 && editDistance(name, key) === 1);
  return close >= 0 ? close + 1 : undefined;
}

function yearOf(year: string | undefined): Pick<GermanDate, 'year' | 'shortYear'> {
  if (!year) return {};
  const value = Number(year);
  return year.length === 2 ? { year: value > 40 ? 1900 + value : 2000 + value, shortYear: true } : { year: value };
}

/** A date at the start of a text, and what follows it. */
function leadingDate(text: string): { date: GermanDate | undefined; rest: string } | undefined {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/.exec(text);
  if (iso) return { date: valid({ day: Number(iso[3]), month: Number(iso[2]), year: Number(iso[1]) }), rest: text.slice(iso[0].length) };

  const numeric = /^(\d{1,2})\s*[./-]\s*(\d{1,2})(?:\s*[./-]?\s*(\d{4}|\d{2}))?\.?(?!\d)/.exec(text);
  if (numeric) return { date: valid({ day: Number(numeric[1]), month: Number(numeric[2]), ...yearOf(numeric[3]) }), rest: text.slice(numeric[0].length) };

  const named = /^(\d{1,2})\s*\.?\s*([A-Za-zÄÖÜäöü]+)\.?,?\s*(\d{4}|\d{2})?(?!\d)/.exec(text);
  const month = named && monthFromName(named[2]!);
  if (named && month) return { date: valid({ day: Number(named[1]), month, ...yearOf(named[3]) }), rest: text.slice(named[0].length) };
  return undefined;
}

/** Reads the ways people write dates on German forms: 17.4.1993, 17.04.93, 17/4/1993, 17. April 1993, 1993-04-17. */
export function parseGermanDate(value: string): GermanDate | undefined {
  const found = leadingDate(value.trim());
  return found?.rest === '' ? found.date : undefined;
}

/**
 * A date with words around it, as people write it into a form: "am 1. Februar", "Freitag, 8. Mai", "5.3.1994 in Ankara".
 * The words must not hold another number, so a text with two dates or a date and a time is not read as one date.
 */
export function findGermanDate(value: string): GermanDate | undefined {
  const start = value.search(/\d/);
  if (start < 0 || /\d/.test(value.slice(0, start))) return undefined;
  const found = leadingDate(value.slice(start).trim());
  return found && !/\d/.test(found.rest) ? found.date : undefined;
}

function valid(date: GermanDate): GermanDate | undefined {
  return date.day >= 1 && date.day <= 31 && date.month >= 1 && date.month <= 31 ? date : undefined;
}

/** `a` is what was written, `b` what is wanted. A year written with two digits fits every century: "35" is 1935 for a birthday and 2035 for a passport. */
export function sameDate(a: GermanDate, b: GermanDate): boolean {
  if (a.day !== b.day || a.month !== b.month) return false;
  if (b.year === undefined || a.year === b.year) return true;
  return a.shortYear === true && a.year !== undefined && a.year % 100 === b.year % 100;
}

/** True when only day and month are swapped, as in 4.17.1993 for 17.4.1993. */
export function isSwapped(a: GermanDate, b: GermanDate): boolean {
  return a.day !== a.month && a.day === b.month && a.month === b.day;
}
