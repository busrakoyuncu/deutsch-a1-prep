import rawPools from '../../content/form-pools.json';
import { variantOf } from '@/core/variants';
import { blueprint, exercise, formPools, type Blueprint, type Exercise, type ExamPart } from './schema';

// Parsing also fills in the defaults. `npm run content:check` has already validated the files at build time.
const files = import.meta.glob<unknown[]>(['/content/a1/*.json', '!/content/a1/lexicon.json'], { eager: true, import: 'default' });
const exams = import.meta.glob<unknown>('/content/exams/*.json', { eager: true, import: 'default' });

export const exercises: Exercise[] = Object.values(files).flatMap((items) => items.map((item) => exercise.parse(item)));
export const blueprints: Blueprint[] = Object.values(exams).map((item) => blueprint.parse(item));

const byId = new Map(exercises.map((item) => [item.id, item]));
export const exerciseById = (id: string): Exercise | undefined => byId.get(id);

const pools = formPools.parse(rawPools);
const shown = new Map<string, Exercise>();
/**
 * The exercise as it is shown. A form that comes back has other names, dates and numbers, so that it cannot be
 * answered from memory: `time` says how often it was answered before. The same `time` always gives the same text.
 */
export function exerciseShown(id: string, time = 0): Exercise | undefined {
  const item = byId.get(id);
  if (item?.type !== 'form' || time <= 0) return item;
  const key = `${id} ${time}`;
  if (!shown.has(key)) shown.set(key, variantOf(item, time, pools));
  return shown.get(key);
}

/** Exercises for free practice. Items reserved for mock exams are never included. */
export const practiceItems = (part: ExamPart): Exercise[] => exercises.filter((item) => item.examPart === part && item.pool === 'practice');

export const availableParts: ExamPart[] = [...new Set(exercises.filter((item) => item.pool === 'practice').map((item) => item.examPart))];
