/**
 * "Leben in Deutschland" questions. Only the civics screens import this file, and they are loaded on demand,
 * so the question text never slows down the rest of the app.
 */
import { joinCivics } from '@/core/civics';
import type { CivicsQuestion } from './schema';
import answers from '../../content/civics/answers.json';

// The official text is not in git. Without it these are empty, and the page says so.
const texts = import.meta.glob<unknown>('/content/lid/questions.json', { eager: true, import: 'default' });
const pictures = import.meta.glob<string>('/content/lid/pictures/*.webp', { eager: true, query: '?url', import: 'default' });

export const civicsQuestions: CivicsQuestion[] = Object.values(texts).flatMap((text) => joinCivics(text, answers));

const byId = new Map(civicsQuestions.map((question) => [question.id, question]));
export const civicsById = (id: string): CivicsQuestion | undefined => byId.get(id);
export const pictureUrl = (file: string): string | undefined => pictures[`/content/lid/pictures/${file}`];
