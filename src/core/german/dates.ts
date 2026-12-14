import { editDistance, months, normalize } from './text';

export interface GermanDate {
  day: number;
  month: number;
  year?: number;
}

function monthFromName(word: string): number | undefined {
  const key = normalize(word);
  if (key.length < 3) return undefined;
  const names = months.map(normalize);
  const exact = names.findIndex((name) => name === key || (key.length === 3 && name.startsWith(key)));
  if (exact >= 0) return exact + 1;
  const close = names.findIndex((name) => name.length > 4 && editDistance(name, key) === 1);
  return close >= 0 ? close + 1 : undefined;
}

function fullYear(year: string | undefined): number | undefined {
  if (!year) return undefined;
  const value = Number(year);
  if (year.length === 4) return value;
  if (year.length === 2) return value > 40 ? 1900 + value : 2000 + value;
  return undefined;
}

/** Reads the ways people write dates on German forms: 17.4.1993, 17.04.93, 17/4/1993, 17. April 1993, 1993-04-17. */
export function parseGermanDate(value: string): GermanDate | undefined {
  const text = value.trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  if (iso) return valid({ day: Number(iso[3]), month: Number(iso[2]), year: Number(iso[1]) });

  const numeric = /^(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]?\s*(\d{2}|\d{4})?\.?$/.exec(text);
  if (numeric) return valid({ day: Number(numeric[1]), month: Number(numeric[2]), year: fullYear(numeric[3]) });

  const named = /^(\d{1,2})\s*\.?\s*([A-Za-zÄÖÜäöü]+)\.?\s*(\d{2}|\d{4})?$/.exec(text);
  if (named) {
    const month = monthFromName(named[2]!);
    if (month) return valid({ day: Number(named[1]), month, year: fullYear(named[3]) });
  }
  return undefined;
}

function valid(date: GermanDate): GermanDate | undefined {
  return date.day >= 1 && date.day <= 31 && date.month >= 1 && date.month <= 31 ? date : undefined;
}

export function sameDate(a: GermanDate, b: GermanDate): boolean {
  return a.day === b.day && a.month === b.month && (b.year === undefined || a.year === b.year);
}

/** True when only day and month are swapped, as in 4.17.1993 for 17.4.1993. */
export function isSwapped(a: GermanDate, b: GermanDate): boolean {
  return a.day !== a.month && a.day === b.month && a.month === b.day;
}
