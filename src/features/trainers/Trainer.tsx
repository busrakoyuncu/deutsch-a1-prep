import type { Exercise } from '@/content/schema';
import { FormTrainer } from './FormTrainer';
import { AudioChoiceTrainer, AudioTrueFalseTrainer } from './ListeningTrainer';
import { MessageTrainer } from './MessageTrainer';
import { OrderTrainer } from './OrderTrainer';
import { AdTrainer, DrillChoiceTrainer, SignTrainer } from './simple';
import { SpeakingTrainer } from './SpeakingTrainer';
import { TextTrainer } from './TextTrainer';
import type { TrainerProps } from './types';
import { VocabTrainer } from './VocabTrainer';

/** Picks the screen for an exercise. A new exercise type needs a schema, a component and one line here. */
export function Trainer({ exercise, ...props }: TrainerProps<Exercise>) {
  switch (exercise.type) {
    case 'form': return <FormTrainer exercise={exercise} {...props} />;
    case 'message': return <MessageTrainer exercise={exercise} {...props} />;
    case 'text_truefalse': return <TextTrainer exercise={exercise} {...props} />;
    case 'ad_choice': return <AdTrainer exercise={exercise} {...props} />;
    case 'sign_truefalse': return <SignTrainer exercise={exercise} {...props} />;
    case 'audio_choice': return <AudioChoiceTrainer exercise={exercise} {...props} />;
    case 'audio_truefalse': return <AudioTrueFalseTrainer exercise={exercise} {...props} />;
    case 'drill_order': return <OrderTrainer exercise={exercise} {...props} />;
    case 'drill_choice': return <DrillChoiceTrainer exercise={exercise} {...props} />;
    case 'vocab': return <VocabTrainer exercise={exercise} {...props} />;
    case 'speak_question':
    case 'speak_request': return <SpeakingTrainer exercise={exercise} {...props} />;
  }
}
