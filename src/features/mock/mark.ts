import type { Exercise } from '@/content/schema';
import { checkForm, openFields } from '@/core/form';
import { maxPointsOf } from '@/core/mock';
import type { Result } from '@/db/progress';
import { formDraft, listeningDraft, textDraft } from '@/features/trainers/drafts';

/** The answer to a question with one right option, as it was left on screen. */
const chosen = (exercise: Exercise, draft: unknown): string | null => {
  const value = exercise.type === 'audio_choice' || exercise.type === 'audio_truefalse' ? listeningDraft(draft).choice : draft;
  return typeof value === 'string' ? value : null;
};

/** True once nothing in the exercise is left open. */
export function isAnswered(exercise: Exercise, draft: unknown): boolean {
  switch (exercise.type) {
    case 'form': {
      const answers = formDraft(draft);
      return openFields(exercise).every((field) => answers[field.id]?.trim());
    }
    case 'message': return typeof draft === 'string' && draft.trim() !== '';
    case 'text_truefalse': return textDraft(draft, exercise.statements.length).every((answer) => answer !== null);
    default: return chosen(exercise, draft) !== null;
  }
}

/**
 * Marks an exercise of a mock exam from what was left on its screen, the way the practice screens mark it.
 * Whatever is open counts as wrong. A message or a spoken card has no marking of its own: without a rating it has no points.
 */
export function markStep(exercise: Exercise, draft: unknown): Result {
  switch (exercise.type) {
    case 'form': {
      const answers = formDraft(draft);
      const marked = checkForm(exercise, answers);
      // An empty form says nothing about what goes wrong in forms.
      const touched = Object.values(answers).some((answer) => answer.trim() !== '');
      return {
        points: marked.filter((field) => field.correct).length,
        maxPoints: marked.length,
        responses: answers,
        errorTags: touched ? [...new Set(marked.flatMap((field) => field.tag ?? []))] : [],
      };
    }
    case 'text_truefalse': {
      const answers = textDraft(draft, exercise.statements.length);
      return { points: exercise.statements.filter((statement, i) => answers[i] === String(statement.correct)).length, maxPoints: exercise.statements.length, responses: answers, errorTags: [] };
    }
    case 'ad_choice':
    case 'sign_truefalse':
    case 'audio_choice':
    case 'audio_truefalse': {
      const value = chosen(exercise, draft);
      return { points: value === String(exercise.correct) ? 1 : 0, maxPoints: 1, responses: value, errorTags: [] };
    }
    default:
      return { points: 0, maxPoints: maxPointsOf(exercise), responses: null, errorTags: [] };
  }
}
