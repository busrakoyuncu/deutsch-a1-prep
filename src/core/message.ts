import type { MessageExercise } from '@/content/schema';
import { normalize } from './german/text';
import { checkWordOrder, splitClauses, type OrderIssue } from './german/word-order';

export type Verdict = 'good' | 'fix' | 'look';

/**
 * `good`: the rule is met. `fix`: a mistake the rules are sure about. `look`: the learner should check, the rules cannot tell.
 */
export type MessageFinding =
  | { kind: 'point'; verdict: 'good' | 'look'; index: number }
  | { kind: 'greeting'; verdict: Verdict; reason?: 'missing' | 'too-formal' | 'too-casual' }
  | { kind: 'closing'; verdict: Verdict; reason?: 'missing' | 'no-name' | 'too-formal' | 'too-casual' }
  | { kind: 'register'; verdict: 'fix'; found: string[]; expected: 'du' | 'sie' }
  | { kind: 'order'; verdict: 'fix'; issue: OrderIssue; sentence: string; suggestion?: string; words: [string, string] }
  | { kind: 'spelling'; verdict: 'look'; word: string; suggestion: string }
  | { kind: 'question-mark'; verdict: 'look'; sentence: string }
  | { kind: 'length'; verdict: 'good' | 'look'; words: number; reason?: 'short' | 'long' };

export interface MessageFeedback {
  words: number;
  findings: MessageFinding[];
  /** Error tags for progress tracking. Only from findings the rules are sure about. */
  errorTags: string[];
}

export const countWords = (text: string): number => (text.trim() === '' ? 0 : text.trim().split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length);

const formalGreeting = /^sehr geehrte/;
const casualGreeting = /^(liebe|lieber|hallo|hi|hey)\b/;
const neutralGreeting = /^(guten tag|guten morgen|guten abend)\b/;
const formalClosing = /\b(mit freundlichen gruessen|mit freundlichem gruss|freundliche gruesse|mfg)\b/;
const casualClosing = /\b(liebe gruesse|lg|bis bald|bis dann|tschuess|bis morgen|alles liebe|dein|deine)\b/;
const neutralClosing = /\b(viele gruesse|herzliche gruesse|schoene gruesse|beste gruesse)\b/;

/** Plain vowels are common when the keyboard has no umlauts. In the exam they are forgiven, but worth knowing. */
const umlautSlips: Record<string, string> = {
  mochte: 'möchte', mochten: 'möchten', konnen: 'können', konnte: 'könnte', fur: 'für', uber: 'über', grusse: 'Grüße', gruse: 'Grüße', grusen: 'Grüßen',
  grussen: 'Grüßen', tschus: 'Tschüs', tschuss: 'Tschüss', schon: 'schön', fruhstuck: 'Frühstück', wunsche: 'wünsche', mussen: 'müssen', zuruck: 'zurück', strasse: 'Straße', heisse: 'heiße',
};
const commonSlips: Record<string, string> = {
  freundin: 'Freundin', freund: 'Freund', party: 'Party', geburtstag: 'Geburtstag', kurs: 'Kurs', termin: 'Termin', uhr: 'Uhr', arzt: 'Arzt', wohnung: 'Wohnung',
  kino: 'Kino', montag: 'Montag', dienstag: 'Dienstag', mittwoch: 'Mittwoch', donnerstag: 'Donnerstag', freitag: 'Freitag', samstag: 'Samstag', sonntag: 'Sonntag', zeit: 'Zeit',
  auto: 'Auto', bahnhof: 'Bahnhof', bus: 'Bus', zug: 'Zug', hotel: 'Hotel', zimmer: 'Zimmer', essen: '', kuchen: 'Kuchen', frau: 'Frau', herr: 'Herr', familie: 'Familie',
};

const duForms = /\b(du|dich|dir|dein|deine|deinen|deinem|deiner)\b/gi;
const sieForms = /(?<!^|[.!?:]\s|\n)\b(Sie|Ihnen|Ihr|Ihre|Ihren|Ihrem|Ihrer)\b/gm;

export function checkMessage(exercise: MessageExercise, text: string): MessageFeedback {
  const words = countWords(text);
  const findings: MessageFinding[] = [];
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);
  const flat = normalize(text);
  const { register } = exercise;

  exercise.points.forEach((point, index) => {
    const covered = point.cues.every((group) => group.some((cue) => ` ${flat} `.includes(cue.startsWith('=') ? ` ${normalize(cue.slice(1))} ` : normalize(cue))));
    findings.push({ kind: 'point', verdict: covered ? 'good' : 'look', index });
  });

  const opening = normalize(lines[0] ?? '');
  if (formalGreeting.test(opening)) findings.push(register === 'sie' ? { kind: 'greeting', verdict: 'good' } : { kind: 'greeting', verdict: 'look', reason: 'too-formal' });
  else if (casualGreeting.test(opening)) {
    const named = /\b(frau|herr)\b/.test(opening);
    findings.push(register === 'du' || named ? { kind: 'greeting', verdict: 'good' } : { kind: 'greeting', verdict: 'look', reason: 'too-casual' });
  } else findings.push(neutralGreeting.test(opening) ? { kind: 'greeting', verdict: 'good' } : { kind: 'greeting', verdict: 'fix', reason: 'missing' });

  const tail = lines.slice(-2).join('\n');
  const ending = normalize(tail);
  const hasFormal = formalClosing.test(ending);
  const hasAny = hasFormal || neutralClosing.test(ending) || casualClosing.test(ending);
  if (!hasAny || lines.length < 2) findings.push({ kind: 'closing', verdict: 'fix', reason: 'missing' });
  else if (hasFormal && register === 'du') findings.push({ kind: 'closing', verdict: 'look', reason: 'too-formal' });
  else if (!hasFormal && !neutralClosing.test(ending) && register === 'sie') findings.push({ kind: 'closing', verdict: 'look', reason: 'too-casual' });
  else {
    const lastLine = normalize(lines.at(-1) ?? '');
    const afterClosing = lastLine.replace(formalClosing, '').replace(neutralClosing, '').replace(casualClosing, '').trim();
    findings.push(afterClosing === '' ? { kind: 'closing', verdict: 'fix', reason: 'no-name' } : { kind: 'closing', verdict: 'good' });
  }

  const wrongForms = [...new Set([...text.matchAll(register === 'du' ? sieForms : duForms)].map((m) => m[0]))];
  if (wrongForms.length > 0) findings.push({ kind: 'register', verdict: 'fix', found: wrongForms, expected: register });

  for (const clause of splitClauses(text)) {
    const result = checkWordOrder(clause);
    if (result.status === 'error' && result.issue && result.words) {
      findings.push({ kind: 'order', verdict: 'fix', issue: result.issue, sentence: clause, suggestion: result.suggestion, words: result.words });
    }
    if (/^(wer|was|wo|wohin|woher|wann|wie|warum|welche[rsn]?|kannst|können|kommst|hast|haben sie|möchtest)\b/i.test(clause) && /[\p{L}\d.]$/u.test(clause)) {
      findings.push({ kind: 'question-mark', verdict: 'look', sentence: clause });
    }
  }

  const seen = new Set<string>();
  for (const [raw] of text.matchAll(/[\p{L}]+/gu)) {
    const suggestion = umlautSlips[raw.toLowerCase()] ?? (raw === raw.toLowerCase() ? commonSlips[raw] : undefined);
    // "schon" is also a correct word, so it is never flagged on its own.
    if (!suggestion || raw.toLowerCase() === 'schon' || seen.has(raw)) continue;
    seen.add(raw);
    findings.push({ kind: 'spelling', verdict: 'look', word: raw, suggestion });
  }

  if (words < 20) findings.push({ kind: 'length', verdict: 'look', words, reason: 'short' });
  else if (words > 60) findings.push({ kind: 'length', verdict: 'look', words, reason: 'long' });
  else findings.push({ kind: 'length', verdict: 'good', words });

  const errorTags = new Set<string>();
  for (const finding of findings) {
    if (finding.verdict !== 'fix') continue;
    if (finding.kind === 'order') errorTags.add(`order.${finding.issue}`);
    else errorTags.add(`message.${finding.kind}`);
  }
  return { words, findings, errorTags: [...errorTags] };
}
