import { useMemo } from 'react';
import { useBlueprint } from '@/content/exam';
import { availableParts } from '@/content/loader';
import type { ExamPart } from '@/content/schema';
import { suggest, type Step } from '@/core/suggest';
import type { Progress } from '@/db/progress';

export function useSuggestion(progress: Progress | undefined, minutes?: number, skip?: ExamPart[]): Step[] {
  const blueprint = useBlueprint();
  return useMemo(
    () => (progress ? suggest({ attempts: progress.attempts, blueprint, available: availableParts, minutes, skip }) : []),
    [progress, blueprint, minutes, skip],
  );
}
