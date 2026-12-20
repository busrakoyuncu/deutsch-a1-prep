import { z } from 'zod';
import { newId } from '@/db/id';
import { createStore } from '@/db/local';
import { validOnly } from '@/db/records';

/** A mock exam that was begun. Its sections are sat one after the other, and it can be left between them or in the middle of one. */
export interface MockRun {
  id: string;
  mock: string;
  /** The section on the table. The ones before it are handed in. */
  section: number;
  /** Where in the section: a step, or one past the last step for the page that hands the section in. */
  position: number;
  /** `rating`: the section is handed in, and the message in it still waits for its points. */
  stage: 'running' | 'rating';
  /** What was chosen or written so far, by step. Nothing is marked before its section is handed in. */
  drafts: Record<string, unknown>;
  /** The points of every step that is marked. */
  results: Record<string, { points: number; maxPoints: number }>;
  /** The time each section was on screen, in seconds. */
  seconds: number[];
  finished: boolean;
  /** The browser refused to store the answers. */
  saveFailed?: boolean;
}

const mockRun: z.ZodType<MockRun> = z.object({
  id: z.string(),
  mock: z.string(),
  section: z.number().int().nonnegative(),
  position: z.number().int().nonnegative(),
  stage: z.enum(['running', 'rating']),
  drafts: z.record(z.string(), z.unknown()),
  results: z.record(z.string(), z.object({ points: z.number(), maxPoints: z.number() })),
  seconds: z.array(z.number().nonnegative()),
  finished: z.boolean(),
  saveFailed: z.boolean().optional(),
});

/** At most one run of each mock exam. A finished one stays until the exam is sat again, so its result can be read again. */
export const runsStore = createStore<MockRun[]>('a1.mock', [], validOnly(mockRun));

export const runOf = (runs: MockRun[], mock: string): MockRun | undefined => runs.find((run) => run.mock === mock);
export const useRun = (mock: string): MockRun | undefined => runOf(runsStore.use(), mock);

/** Changes the run as it is stored now, so a second tab can neither take an answer back nor bring back a section that was handed in. */
export const changeRun = (mock: string, update: (run: MockRun) => Partial<MockRun>): void => {
  runsStore.update((runs) => runs.map((run) => (run.mock === mock ? { ...run, ...update(run) } : run)));
};

/** Starts the exam from its first section. A run of the same exam that is still there is replaced. */
export const startRun = (mock: string, sections: number): void => {
  const run: MockRun = { id: newId(), mock, section: 0, position: 0, stage: 'running', drafts: {}, results: {}, seconds: Array.from({ length: sections }, () => 0), finished: false };
  runsStore.update((runs) => [...runs.filter((other) => other.mock !== mock), run]);
};
