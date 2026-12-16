const ones = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const tens = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];

/** German number words, 0 to 9999. */
export function numberWord(value: number): string {
  if (!Number.isInteger(value) || value < 0 || value > 9999) throw new RangeError(`No number word for ${value}`);
  const join = (word: string, rest: number) => word + (rest > 0 ? numberWord(rest) : '');
  const counted = (count: number) => (count === 1 ? 'ein' : numberWord(count));
  if (value < 20) return ones[value]!;
  if (value < 100) return (value % 10 > 0 ? `${counted(value % 10)}und` : '') + tens[Math.floor(value / 10)]!;
  if (value < 1000) return join(`${counted(Math.floor(value / 100))}hundert`, value % 100);
  return join(`${counted(Math.floor(value / 1000))}tausend`, value % 1000);
}

/** "dritt", "zwölft", "zwanzigst": the ending depends on the sentence. */
export function ordinalStem(value: number): string {
  const irregular: Record<number, string> = { 1: 'erst', 3: 'dritt', 7: 'siebt', 8: 'acht' };
  return irregular[value] ?? numberWord(value) + (value < 20 ? 't' : 'st');
}

const beforeNoun = (digits: string) => (Number(digits) === 1 ? 'ein' : numberWord(Number(digits)));
const months = 'Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember';

/** Names the program would read as German words. */
const names: Record<string, string> = { Can: 'Dschan', Yıldız: 'Jildis', Tomasz: 'Tomasch' };

/** Writes out times, prices, dates and phone numbers the way people say them. Speech programs get many of them wrong. */
export function spoken(text: string): string {
  return text
    .replace(/\b0\d{2,4}(?: \d{2,})+/g, (phone) => phone.split(' ').map((group) => [...group].map((digit) => ones[Number(digit)]).join(' ')).join(', '))
    .replace(/(\d{1,2})[.:](\d{2}) Uhr/g, (_, hour: string, minute: string) => `${beforeNoun(hour)} Uhr${Number(minute) > 0 ? ` ${numberWord(Number(minute))}` : ''}`)
    .replace(/(\d+),(\d{2}) Euro/g, (_, euro: string, cent: string) => (Number(euro) > 0 ? `${beforeNoun(euro)} Euro ${numberWord(Number(cent))}` : `${numberWord(Number(cent))} Cent`))
    .replace(/(\d+)(?= (?:Uhr|Euro)\b)/g, beforeNoun)
    .replace(new RegExp(`(\\b(?:der|die|das) )?(\\d{1,2})\\.(?= (?:bis|${months}|Stock)\\b)`, 'gi'), (_, article: string | undefined, day: string) => `${article ?? ''}${ordinalStem(Number(day))}${article ? 'e' : 'en'}`)
    .replace(/\b([A-Z])(?=\d)/g, '$1 ')
    .replace(/\d+/g, (digits) => numberWord(Number(digits)))
    .replace(/\p{L}+/gu, (word) => names[word] ?? word);
}
