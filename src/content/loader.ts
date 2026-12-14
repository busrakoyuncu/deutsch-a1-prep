import { blueprint, exercise, type Blueprint, type Exercise, type ExamPart } from './schema';

// Parsing also fills in the defaults. `npm run content:check` has already validated the files at build time.
const files = import.meta.glob<unknown[]>(['/content/a1/*.json', '!/content/a1/lexicon.json'], { eager: true, import: 'default' });
const exams = import.meta.glob<unknown>('/content/exams/*.json', { eager: true, import: 'default' });

export const exercises: Exercise[] = Object.values(files).flatMap((items) => items.map((item) => exercise.parse(item)));
export const blueprints: Blueprint[] = Object.values(exams).map((item) => blueprint.parse(item));

const byId = new Map(exercises.map((item) => [item.id, item]));
export const exerciseById = (id: string): Exercise | undefined => byId.get(id);

/** Exercises for free practice. Items reserved for mock exams are never included. */
export const practiceItems = (part: ExamPart): Exercise[] => exercises.filter((item) => item.examPart === part && item.pool === 'practice');

export const availableParts: ExamPart[] = [...new Set(exercises.filter((item) => item.pool === 'practice').map((item) => item.examPart))];
