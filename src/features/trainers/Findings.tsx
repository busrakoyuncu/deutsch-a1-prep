import { useTranslation } from 'react-i18next';
import type { MessageExercise } from '@/content/schema';
import type { MessageFeedback, MessageFinding } from '@/core/message';
import { de, Mixed } from '@/ui/German';
import { Note } from '@/ui/Note';

const order = { fix: 0, look: 1, good: 2 } as const;
const tones = { fix: 'wrong', look: 'info', good: 'right' } as const;

export function Findings({ exercise, feedback }: { exercise: MessageExercise; feedback: MessageFeedback }) {
  const { t } = useTranslation();
  const formal = exercise.register === 'sie';
  // German inside the English sentences is marked, so a screen reader says it the German way.
  const greeting = de(formal ? 'Sehr geehrte Frau …, / Sehr geehrte Damen und Herren,' : 'Liebe … / Lieber … / Hallo …,');
  const closing = de(formal ? 'Mit freundlichen Grüßen' : 'Viele Grüße');

  const textOf = (finding: MessageFinding): string => {
    switch (finding.kind) {
      case 'point': {
        const values = { n: finding.index + 1, point: de(exercise.points[finding.index]?.text ?? '') };
        return finding.verdict === 'good' ? t('message.find.pointGood', values) : t('message.find.pointLook', values);
      }
      case 'greeting':
        if (finding.reason === 'too-formal') return t('message.find.greetingTooFormal', { example: greeting });
        if (finding.reason === 'too-casual') return t('message.find.greetingTooCasual', { example: greeting });
        if (finding.reason === 'unclear') return t('message.find.greetingUnclear', { example: greeting });
        return finding.reason === 'missing' ? t('message.find.greetingMissing', { example: greeting }) : t('message.find.greetingGood');
      case 'closing':
        if (finding.reason === 'too-formal') return t('message.find.closingTooFormal', { example: closing });
        if (finding.reason === 'too-casual') return t('message.find.closingTooCasual', { example: closing });
        if (finding.reason === 'no-name') return t('message.find.closingNoName');
        if (finding.reason === 'unclear') return t('message.find.closingUnclear', { example: closing });
        return finding.reason === 'missing' ? t('message.find.closingMissing', { example: closing }) : t('message.find.closingGood');
      case 'register':
        return t(finding.expected === 'du' ? 'message.find.registerDu' : 'message.find.registerSie', { found: finding.found.map(de).join(', ') });
      case 'order':
        return t(`message.order.${finding.issue}`);
      case 'spelling':
        return t('message.find.spelling', { word: de(finding.word), suggestion: de(finding.suggestion) });
      case 'question-mark':
        return t('message.find.questionMark', { sentence: de(finding.sentence) });
      case 'length':
        if (finding.reason === 'short') return t('message.find.lengthShort', { count: finding.words });
        return finding.reason === 'long' ? t('message.find.lengthLong', { count: finding.words }) : t('message.find.lengthGood', { count: finding.words });
    }
  };

  return (
    <ul className="grid gap-3">
      {[...feedback.findings].sort((a, b) => order[a.verdict] - order[b.verdict]).map((finding, i) => (
        <li key={i}>
          <Note tone={tones[finding.verdict]}>
            <Mixed text={textOf(finding)} />
            {finding.kind === 'order' && (
              <span lang="de" className="mt-1 block">
                <span className="block text-muted">{finding.sentence}</span>
                {finding.suggestion && <span className="block font-semibold">→ {finding.suggestion}</span>}
              </span>
            )}
          </Note>
        </li>
      ))}
    </ul>
  );
}
