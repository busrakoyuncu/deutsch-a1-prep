import { useNavigate } from 'react-router';
import { practiceItems } from '@/content/loader';
import type { ExamPart } from '@/content/schema';
import { levelCheck } from '@/core/suggest';
import type { Mode } from '@/core/types';
import { createStore } from '@/db/local';
import { newId } from '@/db/id';
import type { Progress } from '@/db/progress';
import { buildItems, type Session } from './session';

export const sessionStore = createStore<Session | null>('a1.session', null);

export function useStartSession() {
  const navigate = useNavigate();
  const open = (items: string[], mode: Mode = 'practice') => {
    if (items.length === 0) return;
    sessionStore.set({ id: newId(), mode, items, results: [], draft: null });
    void navigate('/session');
  };
  return {
    startItems: (items: string[]) => open(items),
    startParts: (parts: ExamPart[], progress: Progress) =>
      open(buildItems({ steps: parts.map((part) => ({ part })), itemsOf: practiceItems, ...progress, now: Date.now() })),
    startCheck: (progress: Progress) => open(buildItems({ steps: levelCheck.steps, itemsOf: practiceItems, ...progress, now: Date.now() }), 'check'),
  };
}
