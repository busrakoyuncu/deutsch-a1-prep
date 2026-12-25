/** Checks the A1 topics in `content/course`. Called by `check-content.ts`. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { countedIn, courseLevels, courseTopic, type CourseItem, type CourseTopic } from '../src/content/course-schema';
import { dialogue as dialogueShape, examLinks, word as wordShape } from '../src/content/course-more';
import { drillRules, examPart, topics as wordTopics } from '../src/content/schema';
import { dictionaryOf, labelOf, lookUp, piecesOf } from '../src/core/dictionary';
import { numberOf } from '../src/core/german/numbers';
import { checkWordOrder, splitClauses } from '../src/core/german/word-order';
import { checkBuild, checkWriting, filled, lineOf } from '../src/core/writing';

/** Names of people, companies and towns. They can be written without having been taught. */
const names = new Set('anna tom maria silva klein yilmaz siemens berlin köln münchen hamburg dresden bonn potsdam'.split(' '));

const wordsOf = (text: string) => text.match(/\p{L}[\p{L}-]*/gu) ?? [];
const marked = (text: string) => [...text.matchAll(/<de>(.*?)<\/de>/gs)].map((match) => match[1]!);
/** A word without its ending and its dots, to see whether it is a regular form of a word that was taught: "trinken" and "trinke". An irregular form has to be shown. */
const stem = (word: string) => word.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/(innen|in|sten|ste|est|en|er|em|es|et|st|e|n|t|s)$/, '');

const lineOfItem = (item: CourseItem, answer?: string): string => (item.type === 'build' ? lineOf(item.tiles, item.end) : item.type === 'fill' ? filled(item.text, answer ?? item.answers[0]!) : answer ?? item.answers[0]!);

export function checkCourse(root: string, fail: (id: string, message: string) => void): number {
  const folder = join(root, 'course');
  const read = (file: string): unknown => JSON.parse(readFileSync(join(folder, file), 'utf8'));
  const order = z.array(z.string()).parse(read('order.json'));
  const files = readdirSync(folder).filter((file) => file.endsWith('.json') && file !== 'order.json').map((file) => file.slice(0, -5));
  for (const id of files) if (!order.includes(id)) fail(`course ${id}`, 'is not in order.json, so nobody would see it');
  if (new Set(order).size !== order.length) fail('course/order.json', 'names a topic twice');

  const topics: CourseTopic[] = order.flatMap((id) => {
    if (!files.includes(id)) return fail('course/order.json', `there is no topic "${id}"`), [];
    const parsed = courseTopic.safeParse(read(`${id}.json`));
    if (!parsed.success) return fail(`course ${id}`, z.prettifyError(parsed.error)), [];
    if (parsed.data.id !== id) fail(`course ${id}`, 'has another id than its file');
    return [parsed.data];
  });
  if (topics.map(({ level }) => courseLevels.indexOf(level)).some((level, i, all) => i > 0 && level < all[i - 1]!)) fail('course/order.json', 'has an A1.1 topic after an A1.2 topic');
  const ids = topics.flatMap(countedIn);
  for (const id of ids.filter((one, i) => ids.indexOf(one) !== i)) fail(id, 'is there twice');

  const more = (file: string): unknown => JSON.parse(readFileSync(join(root, 'course-more', file), 'utf8'));
  const dialogues = z.record(z.string(), dialogueShape).parse(more('dialogues.json'));
  const words = z.array(wordShape).parse(more('words.json'));
  const dictionary = dictionaryOf(words);
  const labels = words.map(labelOf);
  for (const label of labels.filter((one, i) => labels.indexOf(one) !== i)) fail('course-more/words.json', `"${label}" is there twice`);
  for (const { de, meaning } of words) if (meaning.en.split('<de>').length !== meaning.en.split('</de>').length || /[äöüßÄÖÜ]/.test(meaning.en.replace(/<de>.*?<\/de>/gs, ''))) fail('course-more/words.json', `the meaning of "${de}" has German without <de>`);
  /** Every word of a text can be tapped, so every word needs its meaning. Letters, endings and names have none. */
  const canBeTapped = (where: string, text: string) => {
    for (const piece of piecesOf(text)) {
      if (!piece.word || piece.text.length < 2 || names.has(piece.text.toLowerCase()) || names.has(piece.text.toLowerCase().replace(/s$/, '')) || /^(ei|ie|eu|äu|sch|ch|st|sp|en|ung|chen)$/.test(piece.text)) continue;
      if (lookUp(dictionary, piece.text, piece.starts).length === 0) fail(where, `"${piece.text}" is not in course-more/words.json`);
    }
  };

  const links = examLinks.parse(more('exam.json'));
  if (links.map(({ topic }) => topic).join() !== order.join()) fail('course-more/exam.json', 'does not name every topic in the order of order.json');
  const places = new Set<string>([...examPart.options, ...drillRules.map((rule) => `grammar/${rule}`), ...wordTopics.map((topic) => `vocab/${topic}`)]);
  for (const { topic, title, practise } of links) {
    if (title.en !== topics.find(({ id: one }) => one === topic)?.title.en) fail('course-more/exam.json', `the title of "${topic}" is not the one of the topic`);
    for (const place of practise) if (!places.has(place)) fail('course-more/exam.json', `"${topic}" leads to "${place}", which does not exist`);
  }
  // A mistake in the exam should always find its explanation.
  for (const place of places) if (place.includes('/') && !links.some(({ practise }) => practise.includes(place))) fail('course-more/exam.json', `no topic leads to "${place}"`);

  /** Every word that was shown with its meaning so far, in this topic or in one before it. */
  const shown = new Set<string>();
  const stems = new Set<string>();
  const teach = (text: string) => wordsOf(text).forEach((word) => { shown.add(word.toLowerCase()); stems.add(stem(word)); });

  for (const topic of topics) {
    const at = `course ${topic.id}`;
    const texts: string[] = [topic.title.en, topic.summary.en];
    for (const section of topic.sections) {
      const where = `${at} "${section.title.en}"`;
      texts.push(section.title.en, section.text?.en ?? '');
      if ((section.text?.en.match(/[.?!](\s|$)/g)?.length ?? 0) > 5) fail(where, 'the text is too long to be read at once');
      for (const line of section.lines ?? []) { teach(line.de); texts.push(line.meaning.en); }
      if (new Set(section.lines?.map((line) => line.de)).size !== (section.lines?.length ?? 0)) fail(where, 'a line is there twice');
      for (const mistake of section.mistakes ?? []) { teach(mistake.right); texts.push(mistake.why.en); if (mistake.wrong === mistake.right) fail(where, `"${mistake.right}" is both wrong and right`); }
      if (section.table) {
        const { head, rows } = section.table;
        for (const [i, row] of rows.entries()) if (row.length !== head.length) fail(where, `row ${i + 1} has ${row.length} cells, the head has ${head.length}`);
        for (const cell of [...head, ...rows.flat()]) typeof cell === 'string' ? teach(cell) : texts.push(cell.en);
      }
    }
    for (const pair of topic.match) { teach(pair.de); texts.push(pair.meaning.en); }
    for (const side of [topic.match.map(({ de }) => de), topic.match.map(({ meaning }) => meaning.en)]) {
      if (new Set(side).size !== side.length) fail(at, `two pairs have the same side: ${side.filter((one, i) => side.indexOf(one) !== i).join(', ')}`);
    }

    const items: CourseItem[] = [...topic.fill, ...topic.build, ...topic.hear, ...topic.write, ...topic.mixed];
    for (const item of items) {
      texts.push(item.meaning.en, 'why' in item && item.why ? item.why.en : '');
      const known = (text: string) => {
        for (const word of wordsOf(text)) {
          const key = word.toLowerCase();
          if (shown.has(key) || names.has(key.replace(/s$/, '')) || numberOf(word) !== undefined || stems.has(stem(word))) continue;
          fail(item.id, `asks for "${word}", which no topic up to here has shown`);
        }
      };
      if (item.type === 'fill') {
        // A gap may ask for a form of a word that was taught: that is what the rule is for. A part of a word is spelling, not a word.
        if (!/[\p{L}]…|…[\p{L}]/u.test(item.text)) item.answers.forEach((answer) => known(answer));
        teach(item.text.replace(/\p{L}*…\p{L}*/gu, ' '));
      } else if (item.type === 'build') {
        teach(item.tiles.join(' '));
        const line = lineOf(item.tiles, item.end);
        for (const other of item.also) {
          if (checkWriting([line], other).verdict !== 'order') fail(item.id, `"${other}" does not have the same words as "${line}" in another order`);
        }
        if (!checkBuild(item, item.tiles)) fail(item.id, 'its own answer is not accepted');
      } else known(item.answers[0]!);

      const lines = item.type === 'build' ? [lineOfItem(item), ...item.also] : item.answers.map((answer) => lineOfItem(item, answer));
      if (item.type !== 'build') for (const answer of item.answers) if (checkWriting(item.answers, answer).verdict !== 'right') fail(item.id, `"${answer}" is not accepted`);
      for (const line of lines) for (const clause of splitClauses(line)) if (checkWordOrder(clause).status === 'error') fail(item.id, `word-order check rejects "${clause}"`);
      for (const line of lines) if (/\s[.,!?]|\s\s/.test(line)) fail(item.id, `odd spaces in "${line}"`);
    }
    for (const line of topic.say) texts.push(line.meaning.en);

    // A conversation may bring a few new words, because every line stands there with its meaning.
    const talk = dialogues[topic.id];
    if (!talk) fail(at, 'has no conversation');
    for (const line of talk?.lines ?? []) {
      texts.push(line.meaning.en);
      for (const clause of splitClauses(line.de)) if (checkWordOrder(clause).status === 'error') fail(at, `word-order check rejects "${clause}" in the conversation`);
    }
    const unknown = new Set((talk?.lines ?? []).flatMap(({ de }) => wordsOf(de)).filter((word) => word.length > 1 && !shown.has(word.toLowerCase()) && !names.has(word.toLowerCase().replace(/s$/, '')) && numberOf(word) === undefined && !stems.has(stem(word))).map((word) => word.toLowerCase()));
    if (unknown.size > 3) fail(at, `the conversation has too many new words: ${[...unknown].join(', ')}`);

    const german = [
      ...topic.sections.flatMap(({ lines = [], mistakes = [], table }) => [...lines.map(({ de }) => de), ...mistakes.map(({ right }) => right), ...(table ? [...table.head, ...table.rows.flat()].filter((cell) => typeof cell === 'string') : [])]),
      ...topic.match.map(({ de }) => de), ...items.map((item) => lineOfItem(item)), ...(talk?.lines ?? []).map(({ de }) => de),
    ];
    german.forEach((text) => canBeTapped(at, text));

    // The same question twice in one topic can be answered from memory.
    const asked = [...topic.write, ...topic.mixed].map((item) => `${item.type} ${lineOfItem(item)}`);
    for (const twice of asked.filter((one, i) => asked.indexOf(one) !== i)) fail(at, `asks "${twice}" twice`);

    for (const text of texts) {
      if (text.split('<de>').length !== text.split('</de>').length || /<de>[^<]*<de>/.test(text) || text.includes('*')) fail(at, `a German word is not marked properly in "${text}"`);
      // A German word in an English sentence needs its mark, or a screen reader says it the English way.
      if (/[äöüßÄÖÜ]/.test(text.replace(/<de>.*?<\/de>/gs, ''))) fail(at, `has German without <de>: "${text}"`);
      marked(text).forEach(teach);
    }
  }
  return topics.length;
}
