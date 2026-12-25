/** Validates every content file. Run by `npm test` and `npm run build`, so broken content never ships. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { blueprint, civicsAnswer, civicsTopics, drillRules, exercise, formPools, mockExam, notes, studyFile, topics, type Blueprint, type CivicsQuestion, type Exercise, type FormExercise, type FormPools, type StudySheet } from '../src/content/schema';
import { joinCivics } from '../src/core/civics';
import { choiceSentence } from '../src/core/drill';
import { checkForm } from '../src/core/form';
import { numberOf } from '../src/core/german/numbers';
import { finiteForms, infinitives } from '../src/core/german/verbs';
import { checkWordOrder, splitClauses } from '../src/core/german/word-order';
import { checkMessage } from '../src/core/message';
import { maxPointsOf } from '../src/core/mock';
import { checkTurn, isReaction, isRequest, questionKind, replyTo, turnsOf } from '../src/core/speaking';
import { answersChanged, singleChanges, variantOf, variantProblems } from '../src/core/variants';
import { jobOf, partnerJobs } from './audio-jobs';
import { checkCourse } from './check-course';

const root = join(import.meta.dirname, '..', 'content');
const errors: string[] = [];
const fail = (id: string, message: string) => errors.push(`${id}: ${message}`);
const readJson = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));

/**
 * Drafting, for content that is still being written, also by several writers at once:
 * `CONTENT_DRAFT=<folder> CONTENT_ONLY=<file> npm run content:check`
 * - Every `*.txt` in the folder is a list of words that count as approved for this run. When the content is done, they go into the lexicon.
 * - A `mocks.json` in the folder adds mock exams to those in `content/mocks.json`.
 * - Recordings are not asked for: they are made at the end.
 * - With CONTENT_ONLY, only the problems of that file in `content/a1` are shown.
 */
const draftFolder = process.env.CONTENT_DRAFT;
const draft = draftFolder !== undefined;
const only = process.env.CONTENT_ONLY;
const own = new Set<string>(only ? [only, only.replace(/\.json$/, '')] : []);

const all: Exercise[] = [];
for (const file of readdirSync(join(root, 'a1')).filter((name) => name.endsWith('.json') && name !== 'lexicon.json')) {
  let read: unknown;
  try {
    read = readJson(join(root, 'a1', file));
  } catch (error) {
    fail(file, `is not valid JSON: ${String(error)}`);
    continue;
  }
  // Ids are collected before the file is checked, so the problems of a file that does not parse still belong to it.
  if (file === only && Array.isArray(read)) for (const item of read) if (typeof item?.id === 'string') own.add(item.id);
  const result = z.array(exercise).safeParse(read);
  if (result.success) all.push(...result.data);
  else fail(file, z.prettifyError(result.error));
}
const blueprints: Blueprint[] = [];
for (const file of readdirSync(join(root, 'exams'))) {
  const result = blueprint.safeParse(readJson(join(root, 'exams', file)));
  if (!result.success) fail(file, z.prettifyError(result.error));
  else {
    blueprints.push(result.data);
    const sum = result.data.blocks.flatMap((b) => b.modules).flatMap((m) => m.parts).reduce((total, part) => total + part.points, 0);
    if (sum !== result.data.rawTotal) fail(file, `parts add up to ${sum}, expected ${result.data.rawTotal}`);
  }
}

/** Question words and prepositions: besides verbs, the only words a free word-order sentence may begin with. */
const smallStarts = new Set('wer was wo woher wohin wann wie warum welche welcher welches um in an am im mit für von bei nach zu'.split(' '));

const audioIndexPath = join(root, 'a1', 'audio', 'index.json');
const audioIndex = existsSync(audioIndexPath) ? z.record(z.string(), z.string()).parse(readJson(audioIndexPath)) : {};

/** What every form must keep, as it was written and in every changed text: five fields to fill in, each answer found in the text and marked right. */
const formRules = (item: FormExercise, fail: (message: string) => void) => {
  const open = item.fields.filter((f) => f.accepted);
  if (open.length !== 5) fail(`has ${open.length} open fields, the exam has 5`);
  for (const f of item.fields) {
    if (Boolean(f.accepted) === Boolean(f.given)) fail(`field "${f.id}" needs either given or accepted`);
    if (f.accepted && !f.evidence) fail(`field "${f.id}" has no evidence`);
    if (f.evidence && !item.situation.includes(f.evidence)) fail(`evidence "${f.evidence}" is not in the situation`);
    if (f.kind === 'choice' && f.accepted?.some((a) => !f.options?.includes(a))) fail(`field "${f.id}": answer is not an option`);
  }
  // The marking must accept every answer the file calls correct.
  for (const f of open) {
    for (const answer of f.accepted ?? []) {
      const result = checkForm(item, { [f.id]: answer }).find((r) => r.fieldId === f.id);
      if (!result?.correct) fail(`marking rejects "${answer}" in "${f.id}" (${result?.tag})`);
    }
  }
  // And it must say no: to what belongs in another field, and to a number that is one off.
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  for (const f of open.filter((field) => field.kind !== 'choice')) {
    const own = f.accepted ?? [];
    const others = open.filter((other) => other !== f).flatMap((other) => other.accepted ?? []);
    const oneOff = f.kind === 'number' ? own.filter((answer) => /^\d+$/.test(answer)).flatMap((answer) => [String(Number(answer) + 1), String(Number(answer) - 1)]) : [];
    for (const wrong of [...others, ...oneOff].filter((answer) => !own.some((right) => same(right, answer)))) {
      const result = checkForm(item, { [f.id]: wrong }).find((r) => r.fieldId === f.id);
      if (result?.correct) fail(`marking accepts "${wrong}" in "${f.id}"`);
    }
  }
};

const ids = new Set<string>();
for (const item of all) {
  if (ids.has(item.id)) fail(item.id, 'duplicate id');
  ids.add(item.id);

  switch (item.type) {
    case 'form':
      formRules(item, (message) => fail(item.id, message));
      break;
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
      if (!draft && (audioIndex[item.id] !== hash || !existsSync(join(root, 'a1', 'audio', `${item.id}.mp3`)))) fail(item.id, 'the recording is missing or out of date. Run "npm run audio"');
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
      if (item.verb >= item.tiles.length) fail(item.id, `the verb is tile ${item.verb}, but there are only ${item.tiles.length} tiles`);
      else if (!finiteForms.has((item.tiles[item.verb] ?? '').toLowerCase())) fail(item.id, `tile ${item.verb} "${item.tiles[item.verb]}" is not a verb form the word-order check knows`);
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
    case 'speak_question':
    case 'speak_request': {
      // The app's own checks must find nothing to ask about in the sentences it shows as good ones.
      const { turns, samples } = turnsOf(item);
      for (const [i, list] of samples.entries()) {
        if (new Set(list.map((sample) => sample.de)).size !== list.length) fail(item.id, 'a sample sentence is there twice');
        for (const sample of list) {
          const doubts = checkTurn(turns[i]!, sample.de, i === 0 ? { word: item.word, stems: item.stems } : undefined).findings.filter((finding) => finding.verdict !== 'good');
          if (doubts.length > 0) fail(item.id, `the checker has doubts about the sample "${sample.de}": ${JSON.stringify(doubts)}`);
        }
      }
      if (item.type === 'speak_question') {
        const last = item.replies.length - 1;
        if (item.replies.some((reply, i) => Boolean(reply.on) === (i === last))) fail(item.id, 'exactly the last reply fits any question and has no "on"');
        for (const sample of item.questions) if (replyTo(sample.de, item.replies) === last) fail(item.id, `the sample "${sample.de}" gets only the reply that fits any question`);
        for (const reply of item.replies) if (questionKind(reply.de) !== undefined) fail(item.id, `the reply "${reply.de}" sounds like a question`);
        if (questionKind(item.partner.question.de) === undefined) fail(item.id, `"${item.partner.question.de}" is not a question the rules know`);
      } else {
        if (!isReaction(item.reply.de)) fail(item.id, `"${item.reply.de}" is not a reaction the rules know`);
        if (!isRequest(item.partner.request.de)) fail(item.id, `"${item.partner.request.de}" is not a request the rules know`);
      }
      for (const { job, hash } of partnerJobs(item)) {
        if (job.lines.some((line) => /\d/.test(line.text))) fail(item.id, 'a number in a partner line is not written out, see src/core/german/spoken.ts');
        if (!draft && (audioIndex[job.id] !== hash || !existsSync(join(root, 'a1', 'audio', `${job.id}.mp3`)))) fail(item.id, `the recording ${job.id} is missing or out of date. Run "npm run audio"`);
      }
      break;
    }
    default:
  }
}

// ---- Vocabulary level: every German word must be taught, be a common form, or be approved in lexicon.json.
const lexiconPath = join(root, 'a1', 'lexicon.json');
const approved = new Set<string>(existsSync(lexiconPath) ? z.array(z.string()).parse(readJson(lexiconPath)) : []);
if (draftFolder && existsSync(draftFolder)) {
  for (const file of readdirSync(draftFolder).filter((name) => name.endsWith('.txt'))) {
    for (const word of readFileSync(join(draftFolder, file), 'utf8').split(/\s+/)) if (word) approved.add(word.toLowerCase());
  }
}
// The same word on two cards would be asked twice.
const cards = new Map<string, string>();
for (const item of all) {
  if (item.type !== 'vocab') continue;
  const key = `${item.article ?? ''} ${item.de}`.trim().toLowerCase();
  if (cards.has(key)) fail(item.id, `the word "${item.de}" already has the card ${cards.get(key)}`);
  else cards.set(key, item.id);
}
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
    case 'drill_choice': return [choiceSentence(item)];
    case 'vocab': return [item.example];
    case 'speak_question':
      return [item.theme, item.word, item.partner.word, item.partner.question.de, ...[...item.questions, ...item.replies, ...item.partner.answers].map((line) => line.de)];
    case 'speak_request':
      return [item.word, item.partner.word, item.reply.de, item.partner.request.de, ...[...item.requests, ...item.partner.reactions].map((line) => line.de)];
  }
};
const unknown = new Map<string, string>();
/** Every place an unknown word is used, for drafts. */
const unknownAt = new Set<string>();
/** Every German word must be taught as a card or approved in the lexicon. Number words up to 100 are known as they are. */
const vocabulary = (id: string, text: string) => {
  // Endings and beginnings such as "-ung" or "ge-" are parts of words, not words.
  for (const w of words(text.replace(/(^|[\s(])-\p{L}+|\p{L}+-(?=[\s,.)]|$)/gu, ' '))) {
    const key = w.toLowerCase();
    if (w.length > 1 && !taught.has(key) && !approved.has(key) && !approved.has(w) && numberOf(w) === undefined) {
      unknown.set(key, id);
      unknownAt.add(`${id}\t${key}`);
    }
  }
};
const checkGerman = (id: string, text: string) => {
  for (const clause of splitClauses(text)) if (checkWordOrder(clause).status === 'error') fail(id, `word-order check rejects "${clause}"`);
  vocabulary(id, text);
};
for (const item of all) for (const text of germanOf(item)) checkGerman(item.id, text);

// ---- Forms that come back with other details: every text that can come out is held to the same rules as the first one.
const poolFile = formPools.safeParse(readJson(join(root, 'form-pools.json')));
if (!poolFile.success) fail('form-pools.json', z.prettifyError(poolFile.error));
const pools: FormPools = poolFile.success ? poolFile.data : {};
/** How many forms can change, and how many changed texts were read. */
const changing = { forms: 0, texts: 0 };
/** `--variants form-hotel` prints some changed texts of that form, to read them. */
const wanted = process.argv.includes('--variants') ? process.argv[process.argv.indexOf('--variants') + 1] : undefined;
for (const item of all) {
  if (item.type !== 'form' || !item.vary) continue;
  if (item.pool === 'mock') fail(item.id, 'a form of a mock exam stays as it is');
  const problems = variantProblems(item, pools);
  for (const problem of problems) fail(item.id, `vary: ${problem}`);
  if (problems.length > 0) continue;
  changing.forms += 1;
  // Each change on its own, then forty times as the app would show it.
  const singles = singleChanges(item, pools);
  const shown = Array.from({ length: 40 }, (_, i) => ({ what: `time ${i + 1}`, form: variantOf(item, i + 1, pools) }));
  const answersOf = (form: FormExercise) => form.fields.filter((f) => f.accepted).map((f) => f.accepted!.join('|'));
  const first = answersOf(item);
  const moved = new Set<number>();
  for (const { what, form } of [...singles, ...shown]) {
    changing.texts += 1;
    formRules(form, (message) => fail(item.id, `changed (${what}): ${message}`));
    checkGerman(item.id, form.situation);
    for (const text of Object.values(form.explanation)) if (/[{}]/.test(text)) fail(item.id, `changed (${what}): the explanation still has a gap: "${text}"`);
    answersOf(form).forEach((answer, i) => answer !== first[i] && moved.add(i));
  }
  if (shown.some(({ form }) => form === item)) fail(item.id, 'vary: found no changed text that works');
  // Answers that stay could be written from memory.
  for (const { what, form } of shown) if (form !== item && answersChanged(item, form) < 2) fail(item.id, `changed (${what}): fewer than two answers are new`);
  if (moved.size < 3) fail(item.id, `vary: only ${moved.size} of the 5 answers ever change`);
  if (wanted === item.id || wanted === 'all') {
    // Names are quick to read. The changes worth reading are the ones with a sentence in them.
    for (const { what, form } of [...singles.filter(({ what: name }) => /→ ".* /.test(name)), ...shown.slice(0, wanted === 'all' ? 2 : 6)]) {
      console.log(`\n== ${item.id}, ${what}\n${form.situation}\n${form.fields.map((f) => `   ${f.accepted ? '?' : '='} ${f.label}: ${(f.accepted ?? [f.given]).join(' | ')}${f.evidence ? `   [${f.evidence}]` : ''}`).join('\n')}\n   ${form.explanation.en}`);
    }
  }
}

// ---- Mock exams: each is a whole exam, part by part, made of exercises that practice never shows.
const draftMocks = draftFolder ? join(draftFolder, 'mocks.json') : '';
const mockFile = z.array(mockExam).safeParse([...(readJson(join(root, 'mocks.json')) as unknown[]), ...(existsSync(draftMocks) ? (readJson(draftMocks) as unknown[]) : [])]);
if (!mockFile.success) fail('mocks.json', z.prettifyError(mockFile.error));
else {
  const byId = new Map(all.map((item) => [item.id, item]));
  const usedIn = new Map<string, string>();
  if (new Set(mockFile.data.map((mock) => mock.id)).size !== mockFile.data.length) fail('mocks.json', 'two mock exams have the same id');
  for (const mock of mockFile.data) {
    for (const [part, list] of Object.entries(mock.parts)) {
      for (const id of list) {
        const item = byId.get(id);
        if (!item) fail(mock.id, `the exercise ${id} does not exist`);
        else if (item.pool !== 'mock') fail(id, 'is part of a mock exam, so its pool must be "mock"');
        else if (item.examPart !== part) fail(id, `is listed under ${part} but belongs to ${item.examPart}`);
        if (usedIn.has(id)) fail(id, 'is used twice in the mock exams');
        usedIn.set(id, mock.id);
      }
    }
    // The introduction is the one part without exercises. Every other part must be worth exactly its points.
    for (const exam of blueprints) {
      for (const part of exam.blocks.flatMap((block) => block.modules).flatMap((module) => module.parts)) {
        if (part.id === 'P1') continue;
        const worth = (mock.parts[part.id] ?? []).reduce((sum, id) => sum + (byId.has(id) ? maxPointsOf(byId.get(id)!) : 0), 0);
        if (worth !== part.points) fail(mock.id, `${part.id} is worth ${worth} points, in ${exam.id} it has ${part.points}`);
      }
    }
    for (const line of [mock.introduction.spell, mock.introduction.number]) checkGerman(mock.id, line.de);
  }
  for (const item of all) if (item.pool === 'mock' && !usedIn.has(item.id)) fail(item.id, 'is kept for a mock exam, but no mock exam uses it');
}

/** English with German words marked: the marks must be closed, and the German in them is held to the same level. */
const english = (id: string, text: string) => {
  if (text.split('<de>').length !== text.split('</de>').length || /<de>[^<]*<de>/.test(text)) fail(id, `unbalanced <de> in "${text}"`);
  for (const [, german] of text.matchAll(/<de>(.*?)<\/de>/gs)) vocabulary(id, german!);
};
// ---- Notes: every part that has exercises has notes, and their German words and examples are held to the same level.
const partNotes = notes.safeParse(readJson(join(root, 'notes.json')));
if (!partNotes.success) fail('notes.json', z.prettifyError(partNotes.error));
else {
  for (const part of new Set(all.map((item) => item.examPart))) if (!partNotes.data[part]) fail('notes.json', `has no notes for ${part}`);
  for (const [part, list] of Object.entries(partNotes.data)) {
    for (const [i, entry] of list.entries()) {
      if ((entry.more?.en.match(/[.?!](\s|$)/g)?.length ?? 0) > 3) fail('notes.json', `${part} note ${i + 1} is too long`);
      for (const text of [entry.point.en, entry.more?.en ?? '']) {
        english(`notes ${part}`, text);
        // A German word in an English sentence needs its mark, or a screen reader says it the English way.
        if (/[äöüßÄÖÜ]/.test(text.replace(/<de>.*?<\/de>/gs, ''))) fail('notes.json', `${part} note ${i + 1} has German without <de>: "${text}"`);
      }
      for (const example of entry.examples ?? []) checkGerman(`notes ${part}`, example.de);
    }
  }
}
// ---- Study material: every part with a page, every vocabulary topic and every grammar rule has it, at the same level.
const checkSheet = (id: string, sheet: StudySheet, named: 'topic' | 'rule' | false) => {
  if (named && (!sheet.de || !sheet.summary)) fail(id, 'a topic or rule needs a German name and a summary');
  // A rule's German name is the term from the course books ("Modalverben"), so only a topic's name is held to the word list.
  if (sheet.de && named !== 'rule') vocabulary(id, sheet.de);
  if (sheet.summary) english(id, sheet.summary.en);
  const titles = sheet.sections.map((section) => section.title.en);
  if (new Set(titles).size !== titles.length) fail(id, 'two sections have the same title');
  for (const section of sheet.sections) {
    const where = `${id} "${section.title.en}"`;
    if (section.text) english(where, section.text.en);
    if (section.text && (section.text.en.match(/[.?!](\s|$)/g)?.length ?? 0) > 3) fail(where, 'the text is longer than three sentences');
    for (const line of section.lines ?? []) { checkGerman(where, line.de); english(where, line.meaning.en); }
    if (new Set(section.lines?.map((line) => line.de)).size !== (section.lines?.length ?? 0)) fail(where, 'a line is there twice');
    for (const mistake of section.mistakes ?? []) {
      // The wrong form is wrong on purpose, so only the right one is held to the rules.
      checkGerman(where, mistake.right);
      english(where, mistake.why.en);
      if (mistake.wrong === mistake.right) fail(where, `"${mistake.right}" is both wrong and right`);
    }
    if (section.table) {
      for (const [i, row] of section.table.rows.entries()) if (row.length !== section.table.head.length) fail(where, `row ${i + 1} has ${row.length} cells, the head has ${section.table.head.length}`);
      for (const cell of [...section.table.head, ...section.table.rows.flat()]) typeof cell === 'string' ? vocabulary(where, cell) : english(where, cell.en);
    }
  }
};
const studyOfFile = (file: string): Record<string, StudySheet> => {
  const result = studyFile.safeParse(readJson(join(root, 'study', file)));
  if (result.success) return result.data;
  fail(`study/${file}`, z.prettifyError(result.error));
  return {};
};
const partSheets = studyOfFile('parts.json');
const topicSheets = studyOfFile('vocab.json');
const ruleSheets = studyOfFile('grammar.json');
const pagedParts = new Set([...all.map((item) => item.examPart), 'P1'].filter((part) => part !== 'vocab' && part !== 'grammar'));
for (const part of pagedParts) if (!partSheets[part]) fail('study/parts.json', `has no study material for ${part}`);
for (const part of Object.keys(partSheets)) if (!pagedParts.has(part as Exercise['examPart'])) fail('study/parts.json', `${part} has no page to show its study material`);
const practised = (key: string, of: (item: Exercise) => string | undefined) => all.some((item) => of(item) === key);
const ofTopic = (item: Exercise) => (item.type === 'vocab' ? item.topic : undefined);
const ofRule = (item: Exercise) => (item.type === 'drill_order' || item.type === 'drill_choice' ? item.rule : undefined);
for (const topic of topics) if (practised(topic, ofTopic) && !topicSheets[topic]) fail('study/vocab.json', `has no study material for ${topic}`);
for (const topic of Object.keys(topicSheets)) if (!practised(topic, ofTopic)) fail('study/vocab.json', `${topic} is not a topic with words`);
for (const rule of drillRules) if (practised(rule, ofRule) && !ruleSheets[rule]) fail('study/grammar.json', `has no study material for ${rule}`);
for (const rule of Object.keys(ruleSheets)) if (!practised(rule, ofRule)) fail('study/grammar.json', `${rule} is not a rule with exercises`);
for (const [part, sheet] of Object.entries(partSheets)) checkSheet(`study ${part}`, sheet, false);
for (const [topic, sheet] of Object.entries(topicSheets)) checkSheet(`study vocab:${topic}`, sheet, 'topic');
for (const [rule, sheet] of Object.entries(ruleSheets)) checkSheet(`study grammar:${rule}`, sheet, 'rule');

if (unknown.size > 0) {
  if (process.argv.includes('--list-unknown')) console.log([...unknown.keys()].sort((a, b) => a.localeCompare(b, 'de')).join(' '));
  // A draft names every word with its exercise, so each writer finds their own.
  if (draft) for (const [id, word] of [...unknownAt].map((place) => place.split('\t'))) fail(id!, `the word "${word}" is not on the A1 list. Use a simpler word, or put it into your word file if every A1 course teaches it`);
  else fail('lexicon', `${unknown.size} words are not on the A1 list. Simplify them or add them to content/a1/lexicon.json: ${[...unknown].slice(0, 15).map(([w, id]) => `${w} (${id})`).join(', ')}`);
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

const courseTopics = checkCourse(root, fail);

const counts = new Map<string, number>();
for (const item of all) counts.set(item.examPart, (counts.get(item.examPart) ?? 0) + 1);
const shown = only ? errors.filter((e) => own.has(e.slice(0, e.indexOf(': ')))) : errors;
if (shown.length > 0) {
  console.error(`Content check failed with ${shown.length} problem(s)${only ? ` in ${only}` : ''}:\n${shown.map((e) => `  - ${e}`).join('\n')}`);
  process.exit(1);
}
if (only) {
  console.log(`Draft OK: ${only} has ${own.size - 2} exercises and no problems. Recordings were not checked.`);
  process.exit(0);
}
if (draft) console.log('Draft: recordings were not checked.');
console.log(`Content OK: ${all.length} exercises (${[...counts].map(([part, n]) => `${part} ${n}`).join(', ')})`);
console.log(`A1 topics OK: ${courseTopics} topics`);
console.log(`Forms OK: ${changing.forms} change when they come back, ${changing.texts} changed texts read`);
console.log(civics.length > 0 ? `Leben in Deutschland OK: ${civics.length} questions` : 'Leben in Deutschland: no questions in content/lid, so the app shows only the facts about the test');
