import { useNavigate } from 'react-router';
import { practiceItems } from '@/content/loader';
import type { ExamPart } from '@/content/schema';
import { createStore } from '@/db/local';
import { newId } from '@/db/id';
import type { Progress } from '@/db/progress';
import { buildItems, type Session } from './session';

export const sessionStore = createStore<Session | null>('a1.session', null);

export function useStartSession() {
  const navigate = useNavigate();
  const open = (items: string[]) => {
    if (items.length === 0) return;
    sessionStore.set({ id: newId(), items, results: [], draft: null });
    void navigate('/session');
  };
  return {
    startItems: open,
    startParts: (parts: ExamPart[], progress: Progress) =>
      open(buildItems({ steps: parts.map((part) => ({ part })), itemsOf: practiceItems, ...progress, now: Date.now() })),
  };
}
