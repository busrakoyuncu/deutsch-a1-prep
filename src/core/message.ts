import type { MessageExercise } from '@/content/schema';
import { normalize, normalizeLoose } from './german/text';
import { checkWordOrder, splitClauses, type OrderIssue } from './german/word-order';

export type Verdict = 'good' | 'fix' | 'look';

/**
 * `good`: the rule is met. `fix`: a mistake the rules are sure about. `look`: the learner should check, the rules cannot tell.
 */
export type MessageFinding =
  | { kind: 'point'; verdict: 'good' | 'look'; index: number }
  | { kind: 'greeting'; verdict: Verdict; reason?: 'missing' | 'unclear' | 'too-formal' | 'too-casual' }
  | { kind: 'closing'; verdict: Verdict; reason?: 'missing' | 'unclear' | 'no-name' | 'too-formal' | 'too-casual' }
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
const casualGreeting = /^(meine? )?(liebe[rs]?|hallo|hi|hey|servus|moin)\b/;
const neutralGreeting = /^(guten tag|guten morgen|guten abend)\b/;
const isGreeting = (line: string) => formalGreeting.test(line) || casualGreeting.test(line) || neutralGreeting.test(line);
/** A short first line that ends with a comma or "!" looks like a greeting, also one the rules do not know. */
const greetingLine = /^[^.?]{1,40}[,!]$/;
/** A greeting typed in front of the first sentence: "Liebe Lena, am Samstag …". The sentence starts after it. */
const greetingInFront = /^(sehr geehrte[rs]?|liebe[rs]?|hallo|hi|hey|guten (tag|morgen|abend))\b[^,.!?]{0,40}[,!]\s*(?=\S)/i;
/** Closings are compared without umlauts, so "Grusse", "Gruesse" and "Grüße" are one word, and so are "Tschus", "Tschues" and "Tschüs". */
const plain = (text: string) => normalizeLoose(text).replace(/([aou])e/g, '$1');
const days = 'montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag';
const formalClosing = /\b(mit freundlichen gruss(e|en)?|mit freundlichem gruss|freundliche grusse|mfg|hochachtungsvoll)\b/;
// "Bis Samstag" closes a message only where it starts the line or sentence. Inside one it is a time: "Ich arbeite bis Samstag."
const casualClosing = new RegExp(`\\b(liebe grusse|lieben gruss|lg|tschuss?|ciao|alles (liebe|gute))\\b|(^|\\bund )bis (bald|dann|gleich|nachher|spater|morgen|${days})\\b`);
/** Any other closing with "Gruß" in it: viele, herzliche, schöne, beste Grüße, mit herzlichen Grüßen, or the word alone. */
const neutralClosing = /(?<!\bliebe[nr]? )\bgruss(e|en)?\b/;
const anyClosing = new RegExp(`${formalClosing.source}|${neutralClosing.source}|${casualClosing.source}`, 'g');
/** A name on a line of its own: one to three words, each with a capital. */
const nameLine = /^\p{Lu}\p{L}*( \p{Lu}\p{L}*){0,2}[.!]?$/u;
/** "Dein Deniz" signs a message off. "Danke für deine Hilfe" does not, so the word has to open a short last line or sentence. */
const signOff = /^(dein|deine) [a-z]+( [a-z]+)?$/;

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
const sieForms = /\b(Sie|Ihnen|Ihr|Ihre|Ihren|Ihrem|Ihrer)\b/g;

/**
 * "Sie" and "Ihr" with a capital are the formal address only inside a sentence: straight after a word, a number or a comma,
 * on the same line. Anywhere else they may start a sentence and mean "she", "they" or "you all".
 */
function formalAddress(text: string): string[] {
  const found = [...text.matchAll(sieForms)].filter((match) => {
    const before = text.slice(0, match.index);
    const gap = /\s*$/.exec(before)?.[0] ?? '';
    return !gap.includes('\n') && /[\p{L}\d,;]$/u.test(before.slice(0, before.length - gap.length));
  });
  return found.map((match) => match[0]);
}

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

  // The greeting is the first line. A subject line may stand above it.
  const [first, second] = [normalize(lines[0] ?? ''), normalize(lines[1] ?? '')];
  const opening = !isGreeting(first) && isGreeting(second) ? second : first;
  if (formalGreeting.test(opening)) findings.push(register === 'sie' ? { kind: 'greeting', verdict: 'good' } : { kind: 'greeting', verdict: 'look', reason: 'too-formal' });
  else if (casualGreeting.test(opening)) {
    const named = /\b(frau|herr)\b/.test(opening);
    findings.push(register === 'du' || named ? { kind: 'greeting', verdict: 'good' } : { kind: 'greeting', verdict: 'look', reason: 'too-casual' });
  } else if (neutralGreeting.test(opening)) findings.push({ kind: 'greeting', verdict: 'good' });
  // The rules do not know every greeting. Only a first line that does not look like one is surely none.
  else findings.push(greetingLine.test(lines[0] ?? '') && countWords(lines[0] ?? '') <= 4 ? { kind: 'greeting', verdict: 'look', reason: 'unclear' } : { kind: 'greeting', verdict: 'fix', reason: 'missing' });

  // The closing is looked for at the end: in the last lines, where a PS or a phone number may follow the name,
  // or, when the message was typed as one paragraph, in its last two sentences.
  const units = lines.length > 1 ? lines : (lines[0] ?? '').split(/(?<=[.!?])\s+/).filter(Boolean);
  const endings = units.slice(lines.length > 1 ? -4 : -2).map(plain);
  const has = (closing: RegExp) => endings.some((unit) => closing.test(unit));
  const signed = units.slice(-2).some((unit) => signOff.test(normalize(unit)));
  const hasFormal = has(formalClosing);
  const hasNeutral = has(neutralClosing);
  const hasClosing = hasFormal || hasNeutral || has(casualClosing);
  if (!hasClosing && !signed) {
    // A name alone at the end: something stands above it, and the rules do not know every closing.
    const named = lines.length > 2 && nameLine.test(lines.at(-1) ?? '');
    findings.push(named ? { kind: 'closing', verdict: 'look', reason: 'unclear' } : { kind: 'closing', verdict: 'fix', reason: 'missing' });
  } else if (hasFormal && register === 'du') findings.push({ kind: 'closing', verdict: 'look', reason: 'too-formal' });
  else if (!hasFormal && !hasNeutral && register === 'sie') findings.push({ kind: 'closing', verdict: 'look', reason: 'too-casual' });
  else {
    // The name is whatever follows the last closing words, on their line or on a later one.
    const after = endings.reduce((rest, unit) => {
      const last = [...unit.matchAll(anyClosing)].at(-1);
      return last ? unit.slice(last.index + last[0].length) : `${rest} ${unit}`;
    }, '');
    const named = signed || (hasClosing && after.trim() !== '');
    findings.push(named ? { kind: 'closing', verdict: 'good' } : { kind: 'closing', verdict: 'fix', reason: 'no-name' });
  }

  const wrongForms = [...new Set(register === 'du' ? formalAddress(text) : [...text.matchAll(duForms)].map((m) => m[0]))];
  if (wrongForms.length > 0) findings.push({ kind: 'register', verdict: 'fix', found: wrongForms, expected: register });

  for (const whole of splitClauses(text)) {
    const clause = whole.replace(greetingInFront, '');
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
