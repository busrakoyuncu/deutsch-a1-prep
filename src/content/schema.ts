import { z } from 'zod';

/** Text shown in the learner's language. Add a language here and every content file is checked for it. */
export const translated = z.object({ en: z.string().min(1) }).strict();

/** Exam parts as they appear on the answer sheet, plus two supporting areas that earn no points themselves. */
export const examPartIds = ['H1', 'H2', 'H3', 'L1', 'L2', 'L3', 'S1', 'S2', 'P1', 'P2', 'P3', 'grammar', 'vocab'] as const;
export const examPart = z.enum(examPartIds);

/**
 * Work notes for one part: what it is, how it works and where people lose points.
 * One bold sentence, at most two plain ones, and German examples where they help.
 */
export const note = z
  .object({
    point: translated,
    more: translated.optional(),
    examples: z.array(z.object({ de: z.string().min(1), meaning: translated }).strict()).min(1).max(2).optional(),
  })
  .strict();
export const notes = z.partialRecord(examPart, z.array(note).min(3).max(5));
export type Note = z.infer<typeof note>;

/** A plain string is German. English is given as a translation and may mark German words as <de>…</de>. */
const studyCell = z.union([z.string().min(1), translated]);

/**
 * One field of study material: what a language teacher would put on the board about one point.
 * A short text, German lines with their meaning, a small table, or common mistakes with the right form.
 */
export const studySection = z
  .object({
    title: translated,
    text: translated.optional(),
    lines: z.array(z.object({ de: z.string().min(1), meaning: translated }).strict()).min(1).max(14).optional(),
    table: z.object({ head: z.array(studyCell).min(2).max(4), rows: z.array(z.array(studyCell)).min(1).max(10) }).strict().optional(),
    mistakes: z.array(z.object({ wrong: z.string().min(1), right: z.string().min(1), why: translated }).strict()).min(1).max(4).optional(),
  })
  .strict()
  .refine((section) => section.lines ?? section.table ?? section.mistakes ?? section.text, 'a section needs a text, lines, a table or mistakes');

/** The study material of a part, a vocabulary topic or a grammar rule. A topic or rule also has a German name and one sentence about it. */
export const studySheet = z
  .object({
    de: z.string().min(1).optional(),
    summary: translated.optional(),
    sections: z.array(studySection).min(2).max(6),
  })
  .strict();
export const studyFile = z.record(z.string(), studySheet);
export type StudySheet = z.infer<typeof studySheet>;
export type StudySection = z.infer<typeof studySection>;
export type StudyCell = z.infer<typeof studyCell>;

export const topics = [
  'person',
  'familie',
  'wohnen',
  'einkaufen',
  'essen',
  'arbeit',
  'freizeit',
  'termine',
  'verkehr',
  'gesundheit',
  'lernen',
  'alltag',
] as const;

const base = {
  id: z.string().regex(/^[a-z0-9-]+$/),
  track: z.literal('a1').default('a1'),
  level: z.enum(['A1', 'B1']).default('A1'),
  topic: z.enum(topics),
  tags: z.array(z.string()).default([]),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
  pool: z.enum(['practice', 'mock']).default('practice'),
  reviewStatus: z.enum(['draft', 'checked']).default('draft'),
};

export const formField = z
  .object({
    id: z.string(),
    label: z.string(),
    /** What the label asks for, in the learner's language. Shown after checking. */
    meaning: translated,
    kind: z.enum(['text', 'number', 'date', 'choice']),
    /** Printed on the form already. A field has either `given` or `accepted`. */
    given: z.string().optional(),
    accepted: z.array(z.string()).min(1).optional(),
    options: z.array(z.string()).min(2).optional(),
    /** Exact words in the situation that contain or lead to the answer. */
    evidence: z.string().optional(),
  })
  .strict();

const slotId = z.string().regex(/^[a-z][a-z0-9]*$/).optional();
/** One or more texts that change together. In a slot's `swap`, `null` leaves out a column of the pool. */
const texts = z.union([z.string().min(1), z.array(z.string().min(1)).min(1)]);

/**
 * What may change when a form comes back, so that it cannot be answered from memory. See `src/core/variants.ts`.
 * Every slot names texts of the form as they stand, and what may take their place.
 */
export const formSlot = z.union([
  /** These texts, wherever they stand as whole words, for one of the others: a name, a town with its postcode, a whole sentence. */
  z.object({
    id: slotId,
    swap: z.union([z.string().min(1), z.array(z.string().min(1).nullable()).min(1)]),
    /** A list in `content/form-pools.json`. */
    from: z.string().optional(),
    /** `set` gives fields a new list of right answers, when the new text changes what is right. */
    with: z.array(z.union([texts, z.object({ to: texts, set: z.record(z.string(), z.array(z.string().min(1)).min(1)).optional() }).strict()])).min(1).optional(),
  }).strict().refine((slot) => Boolean(slot.from) !== Boolean(slot.with), 'needs either "from" or "with"'),
  /** A date, written `5.3.1994` or `1.2.`. Several dates keep their distance. */
  z.object({
    id: slotId,
    date: z.union([z.string(), z.array(z.string()).min(2)]),
    /** How far the year may move, up or down. */
    years: z.number().int().positive().optional(),
    /** `false` keeps the month, when the text says something about it. */
    month: z.literal(false).optional(),
    /** `false` keeps the day, when only one day makes sense: a tenancy starts on the first. */
    day: z.literal(false).optional(),
  }).strict(),
  /** A number, as digits or as a word. `at` are the places in the text, each with the number in it. */
  z.object({
    id: slotId,
    count: z.number().int().min(0),
    min: z.number().int().min(0),
    max: z.number().int(),
    step: z.number().int().positive().optional(),
    at: z.array(z.string().min(1)).min(1),
    /** Fields whose answer is this number plus something: two children, the mother and the father are `{ personen: 2 }`. */
    fields: z.record(z.string(), z.number().int()).optional(),
  }).strict(),
  /** A phone number. The digits after the area code change. */
  z.object({ id: slotId, phone: z.string().regex(/^0\d+ \d{4,}$/) }).strict(),
]);

export const formPools = z.record(z.string(), z.array(z.union([z.string().min(1), z.array(z.string().min(1)).min(2)])).min(2));

export const formExercise = z
  .object({
    ...base,
    type: z.literal('form'),
    examPart: z.literal('S1'),
    title: z.string(),
    formTitle: z.string(),
    situation: z.string(),
    fields: z.array(formField),
    explanation: translated,
    vary: z
      .object({
        slots: z.array(formSlot).min(1),
        /** Said instead of `explanation` when the details have changed. `{id}` is a slot's new text, `{=field}` a field's first right answer. */
        explanation: translated.optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const messageExercise = z
  .object({
    ...base,
    type: z.literal('message'),
    examPart: z.literal('S2'),
    title: z.string(),
    register: z.enum(['du', 'sie']),
    situation: z.string(),
    situationHelp: translated,
    points: z
      .array(
        z
          .object({
            text: z.string(),
            help: translated,
            /** The point counts as probably covered when every group has at least one hit (word stems, lower case). */
            cues: z.array(z.array(z.string()).min(1)).min(1),
          })
          .strict(),
      )
      .length(3),
    phrases: z.array(z.object({ de: z.string(), meaning: translated }).strict()).min(3),
    samples: z
      .array(z.object({ points: z.number().min(0).max(10).multipleOf(0.5), text: z.string(), note: translated }).strict())
      .min(2),
    explanation: translated,
  })
  .strict();

export const textTrueFalse = z
  .object({
    ...base,
    type: z.literal('text_truefalse'),
    examPart: z.literal('L1'),
    format: z.enum(['email', 'note', 'letter']),
    text: z.string(),
    statements: z
      .array(z.object({ text: z.string(), correct: z.boolean(), evidence: z.string(), explanation: translated }).strict())
      .min(2),
  })
  .strict();

const ad = z.object({ site: z.string(), heading: z.string(), lines: z.array(z.string()).min(1) }).strict();

export const adChoice = z
  .object({
    ...base,
    type: z.literal('ad_choice'),
    examPart: z.literal('L2'),
    situation: z.string(),
    ads: z.tuple([ad, ad]),
    correct: z.union([z.literal(0), z.literal(1)]),
    explanation: translated,
  })
  .strict();

export const signTrueFalse = z
  .object({
    ...base,
    type: z.literal('sign_truefalse'),
    examPart: z.literal('L3'),
    place: z.string(),
    sign: z.array(z.string()).min(1),
    statement: z.string(),
    correct: z.boolean(),
    explanation: translated,
  })
  .strict();

/** Who speaks in a recording. Which program voice that is, is decided in `scripts/audio-jobs.ts`. */
export const voiceIds = ['w1', 'm1', 'w2', 'm2', 'w3', 'm3'] as const;

export const pictureIcons = [
  'bag', 'bank', 'bed', 'bike', 'bird', 'book', 'bread', 'bus', 'cake', 'car', 'cat', 'chair', 'cheese', 'cinema', 'city', 'coffee', 'computer', 'cook', 'cooking', 'doctor', 'dog', 'dress', 'drinks', 'ear', 'egg', 'fish',
  'flower', 'football', 'guitar', 'hand', 'lamp', 'mountains', 'museum', 'music', 'pharmacy', 'pizza', 'post', 'rain', 'sea', 'shoes', 'snow', 'soup', 'sun', 'swim', 'table', 'taxi', 'tea', 'teacher', 'tooth', 'train',
  'tree', 'trousers', 'tv', 'walk', 'washer', 'water',
  // Request cards of the speaking exam.
  'bill', 'camera', 'door', 'key', 'light', 'newspaper', 'nosmoking', 'pen', 'phone', 'suitcase', 'ticket',
  // Added with the full set of exercises.
  'baby', 'backpack', 'calendar', 'card', 'carrot', 'cart', 'cloud', 'family', 'fork', 'gift', 'glasses', 'hospital', 'house', 'icecream', 'idcard', 'lift', 'map', 'mobile', 'notebook', 'orange', 'oven', 'package',
  'pencil', 'piano', 'plane', 'pullover', 'radio', 'run', 'ship', 'shop', 'shower', 'sofa', 'stairs', 'stamp', 'tennis', 'thermometer', 'toilet', 'tram', 'trash', 'tshirt', 'umbrella', 'watch', 'wind', 'wine',
] as const;

export const picture = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('icon'), name: z.enum(pictureIcons) }).strict(),
  z.object({ kind: z.literal('clock'), time: z.string().regex(/^\d{1,2}:\d{2}$/) }).strict(),
  z.object({ kind: z.literal('price'), amount: z.string() }).strict(),
  /** A calendar page: a weekday, or a day with its month on top. */
  z.object({ kind: z.literal('date'), top: z.string().optional(), main: z.string() }).strict(),
  z.object({ kind: z.literal('sign'), text: z.string() }).strict(),
]);

const audioLine = z
  .object({
    voice: z.enum(voiceIds),
    text: z.string(),
    /** What the program says, only where the automatic reading of numbers does not fit. */
    say: z.string().optional(),
  })
  .strict();

const listening = {
  ...base,
  /** The recording, one entry per speaker turn. Shown as text after checking. */
  lines: z.array(audioLine).min(1),
  /** Exact words in the recording that prove the answer. */
  evidence: z.string(),
  explanation: translated,
};

/** Pictures for conversations (H1), text for phone messages (H3). */
export const audioChoice = z
  .object({
    ...listening,
    type: z.literal('audio_choice'),
    examPart: z.enum(['H1', 'H3']),
    question: z.string(),
    options: z.array(z.object({ text: z.string(), meaning: translated.optional(), picture: picture.optional() }).strict()).length(3),
    correct: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  })
  .strict();

export const audioTrueFalse = z
  .object({
    ...listening,
    type: z.literal('audio_truefalse'),
    examPart: z.literal('H2'),
    statement: z.string(),
    correct: z.boolean(),
  })
  .strict();

/** Grammar rules in the order they are learnt. The first ones are about word order, the others about forms. */
export const drillRules = [
  'verbs', 'statement', 'inversion', 'w-question', 'yes-no', 'articles', 'accusative', 'negation', 'possessive',
  'modal', 'separable', 'request', 'prepositions', 'numbers', 'past',
] as const;
export type DrillRule = (typeof drillRules)[number];

export const drillOrder = z
  .object({
    ...base,
    type: z.literal('drill_order'),
    examPart: z.literal('grammar'),
    rule: z.enum(drillRules),
    meaning: translated,
    /** Tiles in the correct order. The first tile is shown in place when `fixedStart` is true. */
    tiles: z.array(z.string()).min(3),
    fixedStart: z.boolean().default(false),
    end: z.enum(['.', '?', '!']),
    /** Index of the conjugated verb in `tiles`. */
    verb: z.number().int().min(0),
    /** Other correct orders, as tile indexes. */
    alternatives: z.array(z.array(z.number().int())).default([]),
  })
  .strict();

export const drillChoice = z
  .object({
    ...base,
    type: z.literal('drill_choice'),
    examPart: z.literal('grammar'),
    rule: z.enum(drillRules),
    prompt: translated,
    options: z.array(z.string()).min(2).max(4),
    correct: z.number().int().min(0),
    explanation: translated,
  })
  .strict();

export const vocabItem = z
  .object({
    ...base,
    type: z.literal('vocab'),
    examPart: z.literal('vocab'),
    de: z.string(),
    article: z.enum(['der', 'die', 'das']).optional(),
    plural: z.string().optional(),
    meaning: translated,
    example: z.string(),
  })
  .strict();

/** A German sentence with what it means. */
const said = z.object({ de: z.string().min(1), meaning: translated }).strict();

/** The kinds of question a partner can answer differently: "Was …?", "Wann …?", or a question that starts with the verb. */
export const questionKinds = ['was', 'wann', 'wo', 'wohin', 'wer', 'wie', 'wie-viel', 'wie-lange', 'wie-oft', 'welche', 'warum', 'ja-nein'] as const;

const speaking = {
  ...base,
  /** Beginnings of the words that count as using the card, in small letters: "frühstück" also finds "frühstücken". */
  stems: z.array(z.string().min(3)).min(1),
  /** Who your partner is. Only the steady voices, because every line is short. */
  voice: z.enum(['w1', 'm1', 'w2', 'm2']),
};

/**
 * Speaking part 2. Your card has a theme and a word: you ask a question with the word and your partner answers.
 * Then your partner asks you, with another word of the same theme.
 */
export const speakQuestion = z
  .object({
    ...speaking,
    type: z.literal('speak_question'),
    examPart: z.literal('P2'),
    /** As on the card, after "Thema:". */
    theme: z.string().min(1),
    word: z.string().min(1),
    meaning: translated,
    /** Good questions with the word. */
    questions: z.array(said).min(2).max(3),
    /** What your partner answers. The first reply whose kind of question was asked is said. The last one has no `on` and fits any question. */
    replies: z.array(z.object({ on: z.array(z.enum(questionKinds)).min(1).optional(), de: z.string().min(1), meaning: translated }).strict()).min(2),
    partner: z.object({ word: z.string().min(1), meaning: translated, question: said, answers: z.array(said).min(2).max(3) }).strict(),
  })
  .strict();

/** What a request card shows: a picture, and its German word once the request is checked. */
const requestCard = { picture, word: z.string().min(1), meaning: translated };

/**
 * Speaking part 3. Your card has a picture: you ask your partner for it and your partner reacts.
 * Then your partner asks you for something, and you react.
 */
export const speakRequest = z
  .object({
    ...speaking,
    type: z.literal('speak_request'),
    examPart: z.literal('P3'),
    ...requestCard,
    /** Good requests for the card. */
    requests: z.array(said).min(2).max(3),
    /** How your partner reacts. */
    reply: said,
    partner: z.object({ ...requestCard, request: said, reactions: z.array(said).min(2).max(3) }).strict(),
  })
  .strict();

export const exercise = z.discriminatedUnion('type', [
  formExercise,
  messageExercise,
  textTrueFalse,
  adChoice,
  signTrueFalse,
  audioChoice,
  audioTrueFalse,
  drillOrder,
  drillChoice,
  vocabItem,
  speakQuestion,
  speakRequest,
]);

/**
 * A complete exam: its exercises part by part, in the order they are sat. They are written for this exam and never come up in practice.
 * Speaking part 1 has no exercise. After the introduction the examiner asks for a word to be spelled and for a number.
 */
export const mockExam = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    parts: z.partialRecord(examPart, z.array(z.string()).min(1)),
    introduction: z.object({ spell: said, number: said }).strict(),
  })
  .strict();

export const blueprint = z
  .object({
    id: z.string(),
    name: z.string(),
    provider: z.enum(['telc', 'goethe', 'bamf']),
    level: z.string(),
    /** Raw points before any conversion. */
    rawTotal: z.number(),
    conversion: z.object({ factor: z.number(), roundParts: z.array(examPart), roundModules: z.array(z.string()) }).strict().nullable(),
    reportedTotal: z.number(),
    pass: z.number(),
    grades: z.array(z.object({ min: z.number(), label: z.string() }).strict()),
    blocks: z.array(
      z
        .object({
          id: z.string(),
          minutes: z.number(),
          modules: z.array(
            z
              .object({
                id: z.enum(['hoeren', 'lesen', 'schreiben', 'sprechen']),
                name: z.string(),
                parts: z.array(
                  z
                    .object({ id: examPart, name: z.string(), items: z.number().int(), points: z.number(), plays: z.number().int().optional() })
                    .strict(),
                ),
              })
              .strict(),
          ),
        })
        .strict(),
    ),
  })
  .strict();

/** "Leben in Deutschland": our own part, kept in git. */
export const civicsTopics = ['grundrechte', 'staat', 'wahlen', 'recht', 'alltag', 'verantwortung', 'teilung', 'europa', 'berlin'] as const;
export const civicsAnswer = z.object({ correct: z.number().int().min(0).max(3), topic: z.enum(civicsTopics), explanation: translated }).strict();

const fourOptions = z.tuple([z.string(), z.string(), z.string(), z.string()]);
/** `options` is missing where names or numbers are the same in every language. */
const civicsTranslation = z.object({ question: z.string(), options: fourOptions.optional() }).strict();

/** The file with the official questions is not in git. It may hold more languages than the app shows. */
const officialText = z.object({ en: z.string().min(1) });

/** "Leben in Deutschland": the official text and its translation. Stays out of git, see the README. */
export const civicsText = z
  .object({
    id: z.string().regex(/^lid-[a-z0-9-]+$/),
    /** Number in the official catalogue. Every state starts again at 1. */
    number: z.number().int().min(1),
    state: z.enum(['berlin']).optional(),
    question: z.string(),
    options: fourOptions,
    picture: z.object({ file: z.string(), width: z.number(), height: z.number(), alt: officialText, credit: z.string().optional() }).strict().optional(),
    translation: z.object({ en: civicsTranslation }),
  })
  .strict();

export type Translated = z.infer<typeof translated>;
export type CivicsTopic = (typeof civicsTopics)[number];
export type CivicsAnswer = z.infer<typeof civicsAnswer>;
export type CivicsQuestion = z.infer<typeof civicsText> & CivicsAnswer;
export type ExamPart = z.infer<typeof examPart>;
export type Topic = (typeof topics)[number];
export type Exercise = z.infer<typeof exercise>;
export type ExerciseType = Exercise['type'];
export type FormExercise = z.infer<typeof formExercise>;
export type FormField = z.infer<typeof formField>;
export type FormSlot = z.infer<typeof formSlot>;
export type FormPools = z.infer<typeof formPools>;
export type MessageExercise = z.infer<typeof messageExercise>;
export type TextTrueFalse = z.infer<typeof textTrueFalse>;
export type AdChoice = z.infer<typeof adChoice>;
export type SignTrueFalse = z.infer<typeof signTrueFalse>;
export type AudioChoice = z.infer<typeof audioChoice>;
export type AudioTrueFalse = z.infer<typeof audioTrueFalse>;
export type Listening = AudioChoice | AudioTrueFalse;
export type Picture = z.infer<typeof picture>;
export type PictureIcon = (typeof pictureIcons)[number];
export type VoiceId = (typeof voiceIds)[number];
export type DrillOrder = z.infer<typeof drillOrder>;
export type DrillChoice = z.infer<typeof drillChoice>;
export type VocabItem = z.infer<typeof vocabItem>;
export type SpeakQuestion = z.infer<typeof speakQuestion>;
export type SpeakRequest = z.infer<typeof speakRequest>;
export type Speaking = SpeakQuestion | SpeakRequest;
export type QuestionKind = (typeof questionKinds)[number];
export type Said = z.infer<typeof said>;
export type Blueprint = z.infer<typeof blueprint>;
export type MockExam = z.infer<typeof mockExam>;
