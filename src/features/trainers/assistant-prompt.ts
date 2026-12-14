import type { MessageExercise } from '@/content/schema';
import type { Language } from '@/i18n';

const answerIn: Record<Language, string> = { tr: 'Turkish', en: 'English' };

/** A ready-made request for any AI chat. It contains only the task and the text, no personal details from the app. */
export const assistantPrompt = (exercise: MessageExercise, text: string, language: Language): string => `You are marking a short message from the German A1 exam (Start Deutsch 1, writing part 2).

Task: ${exercise.situation}
${exercise.points.map((point, i) => `${i + 1}. ${point.text}`).join('\n')}

My message:
"""
${text.trim()}
"""

Official marking: each of the 3 points gets 3 (clear), 1.5 (partly clear) or 0 (missing or unclear). Greeting and closing together get 1, 0.5 or 0. The maximum is 10. Mistakes only cost points when they make the text hard to understand.

Please:
1. Give points for each line and say why in one sentence.
2. List my mistakes with the corrected German and a short reason.
3. Show my message again with as few corrections as possible. Use only A1 words.

Explain in ${answerIn[language]}. Keep the German examples in German.`;
