/** Validates every content file. Run by `npm test` and `npm run build`, so broken content never ships. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { blueprint, civicsAnswer, civicsTopics, exercise, notes, type CivicsQuestion, type Exercise } from '../src/content/schema';
import { joinCivics } from '../src/core/civics';
import { checkForm } from '../src/core/form';
import { finiteForms, infinitives } from '../src/core/german/verbs';
import { checkWordOrder, splitClauses } from '../src/core/german/word-order';
import { checkMessage } from '../src/core/message';
import { jobOf } from './audio-jobs';

const root = join(import.meta.dirname, '..', 'content');
const errors: string[] = [];
const fail = (id: string, message: string) => errors.push(`${id}: ${message}`);
const readJson = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));

const all: Exercise[] = [];
for (const file of readdirSync(join(root, 'a1')).filter((name) => name.endsWith('.json') && name !== 'lexicon.json')) {
  const result = z.array(exercise).safeParse(readJson(join(root, 'a1', file)));
  if (result.success) all.push(...result.data);
  else fail(file, z.prettifyError(result.error));
}
for (const file of readdirSync(join(root, 'exams'))) {
  const result = blueprint.safeParse(readJson(join(root, 'exams', file)));
  if (!result.success) fail(file, z.prettifyError(result.error));
  else {
    const sum = result.data.blocks.flatMap((b) => b.modules).flatMap((m) => m.parts).reduce((total, part) => total + part.points, 0);
    if (sum !== result.data.rawTotal) fail(file, `parts add up to ${sum}, expected ${result.data.rawTotal}`);
  }
}

/** Question words and prepositions: besides verbs, the only words a free word-order sentence may begin with. */
const smallStarts = new Set('wer was wo woher wohin wann wie warum welche welcher welches um in an am im mit für von bei nach zu'.split(' '));

const audioIndexPath = join(root, 'a1', 'audio', 'index.json');
const audioIndex = existsSync(audioIndexPath) ? z.record(z.string(), z.string()).parse(readJson(audioIndexPath)) : {};

const ids = new Set<string>();
for (const item of all) {
  if (ids.has(item.id)) fail(item.id, 'duplicate id');
  ids.add(item.id);

  switch (item.type) {
    case 'form': {
      const open = item.fields.filter((f) => f.accepted);
      if (open.length !== 5) fail(item.id, `has ${open.length} open fields, the exam has 5`);
      for (const f of item.fields) {
        if (Boolean(f.accepted) === Boolean(f.given)) fail(item.id, `field "${f.id}" needs either given or accepted`);
        if (f.accepted && !f.evidence) fail(item.id, `field "${f.id}" has no evidence`);
        if (f.evidence && !item.situation.includes(f.evidence)) fail(item.id, `evidence "${f.evidence}" is not in the situation`);
        if (f.kind === 'choice' && f.accepted?.some((a) => !f.options?.includes(a))) fail(item.id, `field "${f.id}": answer is not an option`);
      }
      // The marking must accept every answer the file calls correct.
      for (const f of open) {
        for (const answer of f.accepted ?? []) {
          const result = checkForm(item, { [f.id]: answer }).find((r) => r.fieldId === f.id);
          if (!result?.correct) fail(item.id, `marking rejects "${answer}" in "${f.id}" (${result?.tag})`);
        }
      }
      break;
    }
    case 'message': {
      const best = item.samples.find((s) => s.points === 10);
      if (!best) fail(item.id, 'needs a 10-point sample');
      else {
        const problems = checkMessage(item, best.text).findings.filter((f) => f.verdict !== 'good');
        if (problems.length > 0) fail(item.id, `the checker complains about the 10-point sample: ${JSON.stringify(problems)}`);
      }
      break;
    }
    case 'text_truefalse':
      for (const s of item.statements) if (!item.text.includes(s.evidence)) fail(item.id, `evidence "${s.evidence}" is not in the text`);
      break;
    case 'audio_choice':
    case 'audio_truefalse': {
      const { job, hash } = jobOf(item);
      if (job.lines.some((line) => /\d/.test(line.text))) fail(item.id, 'a number in the recording is not written out, see src/core/german/spoken.ts');
      if (!item.lines.some((line) => line.text.includes(item.evidence))) fail(item.id, `evidence "${item.evidence}" is not in the recording`);
      if (audioIndex[item.id] !== hash || !existsSync(join(root, 'a1', 'audio', `${item.id}.mp3`))) fail(item.id, 'the recording is missing or out of date. Run "npm run audio"');
      if (item.examPart === 'H1' && item.lines.some((line) => line.voice === 'w3' || line.voice === 'm3')) fail(item.id, 'the voices w3 and m3 are not steady enough for conversations');
      if (item.type === 'audio_choice') {
        if (new Set(item.options.map((o) => o.text)).size !== item.options.length) fail(item.id, 'duplicate options');
        const pictures = item.options.filter((o) => o.picture && o.meaning).length;
        if (pictures !== (item.examPart === 'H1' ? 3 : 0)) fail(item.id, 'conversations need a picture and a meaning for every option, phone messages have only text');
      }
      break;
    }
    case 'drill_choice':
      if (item.correct >= item.options.length) fail(item.id, 'correct option does not exist');
      if (new Set(item.options).size !== item.options.length) fail(item.id, 'duplicate options');
      break;
    case 'drill_order': {
      const orders = [item.tiles.map((_, i) => i), ...item.alternatives];
      for (const order of orders) {
        if ([...order].sort((a, b) => a - b).join() !== item.tiles.map((_, i) => i).join()) fail(item.id, `alternative ${order.join()} does not use every tile once`);
        const sentence = order.map((i) => item.tiles[i]).join(' ') + item.end;
        if (checkWordOrder(sentence).status === 'error') fail(item.id, `word-order check rejects "${sentence}"`);
      }
      if (item.fixedStart && item.alternatives.some((a) => a[0] !== 0)) fail(item.id, 'an alternative moves the fixed first tile');
      // The first tile is shown with a small letter. That is only correct German for words that are small inside a sentence.
      const first = (item.tiles[0] ?? '').split(' ')[0]?.toLowerCase() ?? '';
      if (!item.fixedStart && !finiteForms.has(first) && !smallStarts.has(first)) fail(item.id, `the first tile "${item.tiles[0]}" would lose its capital letter on screen. Set fixedStart, or begin with a verb or a question word`);
      break;
    }
    default:
  }
}

// ---- Vocabulary level: every German word must be taught, be a common form, or be approved in lexicon.json.
const lexiconPath = join(root, 'a1', 'lexicon.json');
const approved = new Set<string>(existsSync(lexiconPath) ? z.array(z.string()).parse(readJson(lexiconPath)) : []);
const taught = new Set<string>();
const words = (text: string) => text.replace(/\S+@\S+|www\.\S+/g, ' ').match(/\p{L}[\p{L}-]*/gu) ?? [];
for (const item of all) if (item.type === 'vocab') for (const w of words(`${item.de} ${item.plural ?? ''}`)) taught.add(w.toLowerCase());
for (const form of [...finiteForms, ...infinitives]) taught.add(form);

const germanOf = (item: Exercise): string[] => {
  switch (item.type) {
    case 'form': return [item.situation, item.formTitle, ...item.fields.map((f) => f.label)];
    case 'message': return [item.situation, ...item.points.map((p) => p.text), ...item.phrases.map((p) => p.de), ...item.samples.filter((s) => s.points === 10).map((s) => s.text)];
    case 'text_truefalse': return [item.text, ...item.statements.map((s) => s.text)];
    case 'ad_choice': return [item.situation, ...item.ads.flatMap((a) => [a.heading, ...a.lines])];
    case 'sign_truefalse': return [item.place, ...item.sign, item.statement];
    case 'audio_choice': return [item.question, ...item.lines.map((l) => l.text), ...item.options.map((o) => o.text)];
    case 'audio_truefalse': return [item.statement, ...item.lines.map((l) => l.text)];
    case 'drill_order': return [item.tiles.join(' ')];
    case 'drill_choice': return [item.options[item.correct] ?? ''];
    case 'vocab': return [item.example];
  }
};
const unknown = new Map<string, string>();
const checkGerman = (id: string, text: string) => {
  for (const clause of splitClauses(text)) if (checkWordOrder(clause).status === 'error') fail(id, `word-order check rejects "${clause}"`);
  for (const w of words(text)) {
    const key = w.toLowerCase();
    if (!taught.has(key) && !approved.has(key) && !approved.has(w)) unknown.set(key, id);
  }
};
for (const item of all) for (const text of germanOf(item)) checkGerman(item.id, text);

// ---- Notes: every station that has exercises has notes, and their German examples are held to the same level.
const stationNotes = notes.safeParse(readJson(join(root, 'notes.json')));
if (!stationNotes.success) fail('notes.json', z.prettifyError(stationNotes.error));
else {
  for (const part of new Set(all.map((item) => item.examPart))) if (!stationNotes.data[part]) fail('notes.json', `has no notes for ${part}`);
  for (const [part, list] of Object.entries(stationNotes.data)) {
    for (const [i, entry] of list.entries()) {
      if ((entry.more?.en.match(/[.?!](\s|$)/g)?.length ?? 0) > 3) fail('notes.json', `${part} note ${i + 1} is too long`);
      for (const example of entry.examples ?? []) checkGerman(`notes ${part}`, example.de);
    }
  }
}
if (unknown.size > 0) {
  if (process.argv.includes('--list-unknown')) console.log([...unknown.keys()].sort((a, b) => a.localeCompare(b, 'de')).join(' '));
  fail('lexicon', `${unknown.size} words are not on the A1 list. Simplify them or add them to content/a1/lexicon.json: ${[...unknown].slice(0, 15).map(([w, id]) => `${w} (${id})`).join(', ')}`);
}

// ---- Leben in Deutschland: 300 general questions and 10 about Berlin, each with exactly one answer.
const answerFile = readJson(join(root, 'civics', 'answers.json'));
const answers = z.record(z.string(), civicsAnswer).safeParse(answerFile);
if (!answers.success) fail('civics/answers.json', z.prettifyError(answers.error));
else {
  const expected = [...Array.from({ length: 300 }, (_, i) => `lid-${i + 1}`), ...Array.from({ length: 10 }, (_, i) => `lid-berlin-${i + 1}`)];
  if (Object.keys(answers.data).join() !== expected.join()) fail('civics/answers.json', 'needs exactly the questions 1 to 300 and berlin 1 to 10, in order');
  for (const [id, { topic }] of Object.entries(answers.data)) if ((topic === 'berlin') !== id.startsWith('lid-berlin-')) fail(id, `does not belong to "${topic}"`);
}
let civics: CivicsQuestion[] = [];
const civicsPath = join(root, 'lid', 'questions.json');
if (existsSync(civicsPath)) {
  try {
    civics = joinCivics(readJson(civicsPath), answerFile);
  } catch (error) {
    fail('lid/questions.json', error instanceof z.ZodError ? z.prettifyError(error) : String(error));
  }
  const general = civics.filter((q) => !q.state);
  if (general.length !== 300 || civics.length !== 310) fail('lid/questions.json', `has ${general.length} general and ${civics.length - general.length} Berlin questions, expected 300 and 10`);
  if (new Set(civics.map((q) => q.id)).size !== civics.length) fail('lid/questions.json', 'has a question twice');
  for (const topic of civicsTopics) if (!civics.some((q) => q.topic === topic)) fail('lid/questions.json', `has no question about "${topic}"`);
  for (const q of civics) {
    if ([q.question, ...q.options].some((part) => part.trim() === '')) fail(q.id, 'has an empty text');
    if (new Set(q.options).size !== 4) fail(q.id, 'has the same option twice');
    if (q.id !== `lid-${q.state ? `${q.state}-` : ''}${q.number}`) fail(q.id, 'id and number do not match');
    if (q.picture && !existsSync(join(root, 'lid', 'pictures', q.picture.file))) fail(q.id, `picture ${q.picture.file} is missing`);
  }
}

const counts = new Map<string, number>();
for (const item of all) counts.set(item.examPart, (counts.get(item.examPart) ?? 0) + 1);
if (errors.length > 0) {
  console.error(`Content check failed with ${errors.length} problem(s):\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  process.exit(1);
}
console.log(`Content OK: ${all.length} exercises (${[...counts].map(([part, n]) => `${part} ${n}`).join(', ')})`);
console.log(civics.length > 0 ? `Leben in Deutschland OK: ${civics.length} questions` : 'Leben in Deutschland: no questions in content/lid, so the app shows only the facts about the test');
