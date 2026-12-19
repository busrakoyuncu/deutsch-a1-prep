import { normalizeLoose } from './text';

/** The form in which number words are compared: "fünf", "fuenf" and "funf" are one word. */
const plain = (word: string) => normalizeLoose(word).replace(/([aou])e/g, '$1');

const small = ['null', 'ein', 'zwei', 'drei', 'vier', 'funf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwolf', 'dreizehn', 'vierzehn', 'funfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const tens = ['zwanzig', 'dreissig', 'vierzig', 'funfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
const ordinals = ['erst', 'zweit', 'dritt', 'viert', 'funft', 'sechst', 'siebt', 'acht', 'neunt', 'zehnt', 'elft', 'zwolft'];

/**
 * The number a German word names: "vier" is 4, "eine" is 1, "einundzwanzig" is 21, and "dritten" is 3 as well.
 * Numbers up to 100 and ordinals up to the twelfth are known. Any other word gives `undefined`.
 */
export function numberOf(word: string): number | undefined {
  const key = plain(word);
  if (/^(eins|eine[rnms]?)$/.test(key)) return 1;
  if (key === 'zwo') return 2;
  if (key === 'hundert' || key === 'einhundert') return 100;
  if (small.includes(key)) return small.indexOf(key);
  if (tens.includes(key)) return (tens.indexOf(key) + 2) * 10;

  const [, ones = '', more = ''] = /^([a-z]+)und([a-z]+)$/.exec(key) ?? [];
  if (small.indexOf(ones) >= 1 && small.indexOf(ones) <= 9 && tens.includes(more)) return (tens.indexOf(more) + 2) * 10 + small.indexOf(ones);

  const [, stem = ''] = /^([a-z]+?)e[rnms]?$/.exec(key) ?? [];
  return ordinals.includes(stem) ? ordinals.indexOf(stem) + 1 : undefined;
}
