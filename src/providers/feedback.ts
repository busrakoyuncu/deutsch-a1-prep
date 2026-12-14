import type { MessageExercise } from '@/content/schema';
import { checkMessage, type MessageFeedback } from '@/core/message';

/**
 * Where feedback on free text comes from. The rule-based version runs in the browser.
 * An AI version would call a small server function, so that its key never reaches the browser.
 */
export interface FeedbackProvider {
  checkMessage: (exercise: MessageExercise, text: string) => Promise<MessageFeedback>;
}

const ruleBased: FeedbackProvider = { checkMessage: async (exercise, text) => checkMessage(exercise, text) };

export const feedback: FeedbackProvider = ruleBased;
