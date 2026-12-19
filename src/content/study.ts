import grammar from '../../content/study/grammar.json';
import parts from '../../content/study/parts.json';
import vocab from '../../content/study/vocab.json';
import { studyFile, type ExamPart, type StudySheet } from './schema';

const sheets = new Map<string, StudySheet>([
  ...Object.entries(studyFile.parse(parts)),
  ...Object.entries(studyFile.parse(vocab)).map(([topic, sheet]) => [`vocab:${topic}`, sheet] as const),
  ...Object.entries(studyFile.parse(grammar)).map(([rule, sheet]) => [`grammar:${rule}`, sheet] as const),
]);

/**
 * The study material of a part (`S1`), a vocabulary topic (`vocab:wohnen`) or a grammar rule (`grammar:modal`).
 * Checked by `npm run content:check`, like every other content file.
 */
export const studyOf = (part: ExamPart, group?: string): StudySheet | undefined => sheets.get(group ? `${part}:${group}` : part);
