import { z } from 'zod';
import raw from '../../content/mocks.json';
import { mockExam, type MockExam } from './schema';

/** The mock exams, in the order they are offered. Checked by `npm run content:check`, like every other content file. */
export const mocks: MockExam[] = z.array(mockExam).parse(raw);

export const mockById = (id: string): MockExam | undefined => mocks.find((mock) => mock.id === id);
