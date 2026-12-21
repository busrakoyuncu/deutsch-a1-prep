/**
 * Makes the drills for numbers, clock times, dates and prices: `npm run drills`.
 * These follow fixed patterns, so they are worked out here instead of written by hand. The number words come from the
 * same code that reads numbers aloud in the recordings. The result is `content/a1/drills-numbers.json`: never edit that
 * file by hand, change the lists here. A test makes sure the file is what this code makes.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { numberWord, ordinalStem } from '../src/core/german/spoken';

type Topic = 'person' | 'familie' | 'einkaufen' | 'essen' | 'arbeit' | 'freizeit' | 'termine' | 'verkehr' | 'gesundheit' | 'lernen' | 'alltag' | 'wohnen';
interface Drill {
  id: string;
  type: 'drill_choice';
  examPart: 'grammar';
  topic: Topic;
  rule: 'numbers';
  difficulty: 1 | 2;
  prompt: { en: string };
  options: string[];
  correct: number;
  explanation: { en: string };
}

const drills: Drill[] = [];
/** The right answer comes first in `options` and is moved to a place that changes from drill to drill. */
function add(id: string, topic: Topic, prompt: string, [right, ...wrong]: string[], explanation: string, difficulty: 1 | 2 = 1) {
  const correct = drills.length % 3;
  const options = [...wrong.slice(0, correct), right!, ...wrong.slice(correct)];
  if (new Set(options).size !== 3) throw new Error(`${id} has an option twice: ${options.join(', ')}`);
  drills.push({ id: `num-${id}`, type: 'drill_choice', examPart: 'grammar', topic, rule: 'numbers', difficulty, prompt: { en: prompt }, options, correct, explanation: { en: explanation } });
}
const swapped = (n: number) => (n % 10) * 10 + Math.floor(n / 10);
const inWord = (n: number) => (n === 1 ? 'ein' : numberWord(n));

// ---- Numbers from 21 to 99: the ones are said first.
const topics: Topic[] = ['einkaufen', 'alltag', 'person', 'wohnen', 'arbeit'];
for (const [i, n] of [24, 36, 47, 58, 62, 73, 81, 95, 29, 68].entries()) {
  const parts = `${inWord(n % 10)}-und-${numberWord(n - (n % 10))}`;
  const near = n + (n < 60 ? 10 : -10);
  if (i % 2 === 0) add(`${n}`, topics[i % 5]!, `Which number is ${n}?`, [numberWord(n), numberWord(swapped(n)), numberWord(near)], `The ones come first: ${parts}.`);
  else add(`${n}`, topics[i % 5]!, `Which number is this?\n${numberWord(n)}`, [`${n}`, `${swapped(n)}`, `${near}`], `The ones come first: ${parts} is ${n}.`);
}

// ---- 14 or 40? The two sound alike.
const badTeen: Record<number, string> = { 14: 'vierundzehn', 15: 'fünfundzehn', 16: 'sechszehn', 17: 'siebenzehn', 18: 'achtundzehn', 19: 'neunundzehn' };
for (const [i, n] of [14, 15, 16, 17, 18, 19].entries()) {
  const ten = (n - 10) * 10;
  const short = n === 16 || n === 17 ? ` It is ${numberWord(n)}, not ${badTeen[n]}.` : '';
  if (i % 2 === 0) add(`${n}`, 'alltag', `Which number is ${n}?`, [numberWord(n), numberWord(ten), badTeen[n]!], `${n} ends in -zehn: ${numberWord(n)}. ${ten} ends in -zig: ${numberWord(ten)}.${short}`);
  else add(`${ten}`, 'einkaufen', `Which number is this?\n${numberWord(ten)}`, [`${ten}`, `${n}`, `${ten + 10 > 90 ? ten - 10 : ten + 10}`], `-zig is the ten: ${numberWord(ten)} is ${ten}. ${numberWord(n)} is ${n}.`);
}

// ---- Clock times as people say them.
const hour = (h: number) => numberWord(((h + 11) % 12) + 1);
const clock = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`;
function said(h: number, m: number): string {
  if (m === 0) return `${hour(h)} Uhr`;
  if (m === 15) return `Viertel nach ${hour(h)}`;
  if (m === 30) return `halb ${hour(h + 1)}`;
  if (m === 45) return `Viertel vor ${hour(h + 1)}`;
  return m < 30 ? `${numberWord(m)} nach ${hour(h)}` : `${numberWord(60 - m)} vor ${hour(h + 1)}`;
}
const english = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
function whyTime(h: number, m: number): string {
  const [now, next] = [english[h % 12]!, english[(h + 1) % 12]!];
  if (m === 30) return `${said(h, m)} is half an hour before ${next}.`;
  if (m === 15) return `${said(h, m)} is a quarter of an hour after ${now}.`;
  if (m === 45) return `${said(h, m)} is a quarter of an hour before ${next}.`;
  return m < 30 ? `nach means after: ${said(h, m)} is ${m} minutes after ${now}.` : `vor means before: ${said(h, m)} is ${60 - m} minutes before ${next}.`;
}
/** Two times that a learner mixes up with this one. */
function mixedUp(h: number, m: number): [number, number][] {
  if (m === 30) return [[h + 1, 30], [h, 15]];
  if (m === 15) return [[h - 1, 45], [h, 30]];
  if (m === 45) return [[h + 1, 15], [h - 1, 45]];
  return [[m < 30 ? h - 1 : h + 1, 60 - m], [h + 1, m]];
}
const times: [number, number][] = [[3, 30], [12, 30], [6, 15], [1, 15], [8, 45], [10, 45], [4, 10], [7, 50], [5, 5], [10, 55], [9, 20], [2, 40]];
for (const [i, [h, m]] of times.entries()) {
  const others = mixedUp(h, m).map(([oh, om]) => [((oh + 11) % 12) + 1, om] as const);
  if (i % 2 === 0) add(`uhr-${h}-${m}`, 'termine', `It is ${clock(h, m)}. Which sentence is right?`, [`Es ist ${said(h, m)}.`, ...others.map(([oh, om]) => `Es ist ${said(oh, om)}.`)], whyTime(h, m), m % 15 === 0 ? 1 : 2);
  else add(`uhr-${h}-${m}`, 'termine', `What time is it?\nEs ist ${said(h, m)}.`, [clock(h, m), ...others.map(([oh, om]) => clock(oh, om))], whyTime(h, m), m % 15 === 0 ? 1 : 2);
}

// ---- Times in announcements and timetables: 24 hours, and the minutes as a number.
const official = (h: number, m: number) => `${numberWord(h)} Uhr${m > 0 ? ` ${numberWord(m)}` : ''}`;
const places = ['The train leaves', 'The bus leaves', 'The film starts', 'The plane leaves', 'The practice opens', 'The course starts', 'The train arrives', 'The museum closes'];
for (const [i, [h, m]] of ([[14, 35], [17, 12], [21, 45], [13, 25], [15, 50], [19, 15], [18, 40], [20, 30]] as const).entries()) {
  const why = `Announcements and timetables use the 24-hour clock: ${official(h, m)} is ${clock(h, m)}.`;
  const topic = i % 2 === 0 ? 'verkehr' : 'freizeit';
  if (i % 2 === 0) add(`zeit-${h}-${m}`, topic, `${places[i]} at ${clock(h, m)}. What do you hear?`, [official(h, m), official(h - 10, m), official(h, swapped(m))], why, 2);
  else add(`zeit-${h}-${m}`, topic, `When is it?\n${official(h, m)}`, [clock(h, m), clock(h - 10, m), clock(h, swapped(m))], why, 2);
}

// ---- Dates: "der erste Mai", "am ersten Mai".
const badDate: Record<number, string> = { 1: 'einst', 3: 'dreit', 7: 'siebst', 8: 'achtst' };
const wrongStem = (day: number) => badDate[day] ?? numberWord(day) + (day < 20 ? 'st' : 't');
const rule = (day: number) => (badDate[day] ? `${ordinalStem(day)}e is one of four special forms: erste, dritte, siebte, achte.` : day < 20 ? 'Up to 19 the date ends in -te.' : 'From 20 on the date ends in -ste.');
const dates: [number, string, string, string, Topic][] = [
  [1, 'am', 'Der Kurs beginnt am … März.', 'The course starts on 1 March.', 'lernen'],
  [3, 'am', 'Ich habe am … Mai Zeit.', 'I have time on 3 May.', 'termine'],
  [7, 'der', 'Heute ist der … Juni.', 'Today is 7 June.', 'termine'],
  [8, 'am', 'Wir fahren am … August nach Hamburg.', 'We are going to Hamburg on 8 August.', 'verkehr'],
  [12, 'der', 'Morgen ist der … April.', 'Tomorrow is 12 April.', 'termine'],
  [16, 'am', 'Der Termin ist am … Juli.', 'The appointment is on 16 July.', 'gesundheit'],
  [20, 'am', 'Meine Mutter hat am … Januar Geburtstag.', 'My mother has her birthday on 20 January.', 'familie'],
  [25, 'der', 'Heute ist der … Oktober.', 'Today is 25 October.', 'termine'],
  [31, 'am', 'Das Büro ist am … Dezember geschlossen.', 'The office is closed on 31 December.', 'arbeit'],
  [2, 'der', 'Heute ist Montag, der … Februar.', 'Today is Monday, 2 February.', 'termine'],
];
for (const [day, before, sentence, meaning, topic] of dates) {
  const end = before === 'am' ? 'en' : 'e';
  const right = ordinalStem(day) + end;
  add(`datum-${day}`, topic, `${meaning} Which word fits the gap?\n${sentence}`, [right, numberWord(day), wrongStem(day) + end], `${rule(day)} After ${before} it is ${before} ${right}.`, day > 12 ? 2 : 1);
}

// ---- Prices: the euros, the word Euro, then the cents.
const price = (euro: number, cent: number) => `${inWord(euro)} Euro ${numberWord(cent)}`;
const tag = (euro: number, cent: number) => `${euro},${String(cent).padStart(2, '0')} €`;
const things = ['The bread costs', 'The ticket costs', 'The coffee costs', 'The book costs', 'The pizza costs', 'The shoes cost', 'The cheese costs', 'The trousers cost'];
for (const [i, [euro, cent]] of ([[2, 50], [12, 80], [3, 90], [17, 40], [9, 60], [49, 90], [4, 70], [38, 50]] as const).entries()) {
  const teen = cent / 10 + 10;
  const other = euro < 13 ? euro + 10 : swapped(euro);
  const why = `Euros first, then the cents: ${price(euro, cent)}. ${numberWord(cent)} is ${cent}, ${numberWord(teen)} is ${teen}.`;
  const topic = i % 2 === 0 ? 'einkaufen' : 'essen';
  if (i % 2 === 0) add(`preis-${euro}-${cent}`, topic, `${things[i]} €${euro}.${cent}. What do you hear?`, [price(euro, cent), price(euro, teen), price(other, cent)], why);
  else add(`preis-${euro}-${cent}`, topic, `What is the price?\n${price(euro, cent)}`, [tag(euro, cent), tag(euro, teen), tag(other, cent)], why);
}

export const numberDrills = drills;
export const numberDrillsFile = `${JSON.stringify(drills, null, 2)}\n`;

if (process.argv[1]?.endsWith('generate-drills.ts')) {
  writeFileSync(join(import.meta.dirname, '..', 'content/a1/drills-numbers.json'), numberDrillsFile);
  console.log(`Drills OK: ${drills.length} for numbers, times, dates and prices`);
}
