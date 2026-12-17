import { useMemo } from 'react';
import { useBlueprint } from '@/content/exam';
import { availableParts } from '@/content/loader';
import { suggest, type Step } from '@/core/suggest';
import type { Progress } from '@/db/progress';

export function useSuggestion(progress: Progress | undefined): Step | undefined {
  const blueprint = useBlueprint();
  return useMemo(() => progress && suggest({ attempts: progress.attempts, blueprint, available: availableParts }), [progress, blueprint]);
}
