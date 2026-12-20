import type { Exercise, Translated } from '@/content/schema';
import { choiceSentence, solution } from '@/core/drill';

/** The right answer in German, and what it was about, for the list at the end of a round. */
export function solutionOf(exercise: Exercise): { german: string; note?: Translated } {
  switch (exercise.type) {
    case 'form': return { german: exercise.title, note: exercise.explanation };
    case 'message': return { german: exercise.title };
    case 'text_truefalse': return { german: exercise.statements.map((s) => `${s.text} (${s.correct ? 'richtig' : 'falsch'})`).join('\n') };
    case 'ad_choice': return { german: `${exercise.situation} → ${exercise.ads[exercise.correct].heading}`, note: exercise.explanation };
    case 'sign_truefalse': return { german: `${exercise.statement} (${exercise.correct ? 'richtig' : 'falsch'})`, note: exercise.explanation };
    case 'audio_choice': return { german: `${exercise.question} → ${exercise.options[exercise.correct]?.text}`, note: exercise.explanation };
    case 'audio_truefalse': return { german: `${exercise.statement} (${exercise.correct ? 'richtig' : 'falsch'})`, note: exercise.explanation };
    case 'drill_order': return { german: solution(exercise), note: exercise.meaning };
    case 'drill_choice': return { german: choiceSentence(exercise), note: exercise.explanation };
    case 'vocab': return { german: exercise.article ? `${exercise.article} ${exercise.de}` : exercise.de, note: exercise.meaning };
    // The first sample: one good sentence for the card.
    case 'speak_question': return { german: exercise.questions[0]!.de, note: exercise.questions[0]!.meaning };
    case 'speak_request': return { german: exercise.requests[0]!.de, note: exercise.requests[0]!.meaning };
  }
}
