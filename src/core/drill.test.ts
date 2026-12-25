import { describe, expect, it } from 'vitest';
import { exercises } from '@/content/loader';
import type { DrillChoice, DrillOrder } from '@/content/schema';
import { checkOrder, choiceSentence, mixedTiles, sentenceFrom, solution, tileLabels } from './drill';
import { checkIntroduction, introductionSentences, spelled } from './introduction';

const drills = exercises.filter((item): item is DrillOrder => item.type === 'drill_order');

const choice = (en: string, options: string[], correct: number): DrillChoice => ({
  id: 't', type: 'drill_choice', track: 'a1', level: 'A1', examPart: 'grammar', topic: 'alltag', tags: [], difficulty: 1, pool: 'practice',
  reviewStatus: 'draft', rule: 'verbs', prompt: { en }, options, correct, explanation: { en: '' },
});

describe('the sentence of a choice drill', () => {
  it('fills the gap with the right option', () => {
    expect(choiceSentence(choice('Which word fits the gap?\nMeine Schwester … in Hamburg.', ['wohnen', 'wohnt'], 1))).toBe('Meine Schwester wohnt in Hamburg.');
  });
  it('keeps the capital letter when the gap starts the sentence', () => {
    expect(choiceSentence(choice('Which word fits the gap?\n… du am Samstag?', ['Arbeitest', 'Arbeitst'], 0))).toBe('Arbeitest du am Samstag?');
  });
  it('is the right option itself when there is no gap', () => {
    expect(choiceSentence(choice('Which sentence is correct?', ['Ich habe zwei Kinder.', 'Ich habe zwei Kinds.'], 0))).toBe('Ich habe zwei Kinder.');
  });
  it('gives a whole sentence for every choice drill with a gap', () => {
    for (const drill of exercises.filter((item): item is DrillChoice => item.type === 'drill_choice')) {
      const sentence = choiceSentence(drill);
      expect(sentence, drill.id).not.toContain('…');
      expect(sentence, drill.id).toContain(drill.options[drill.correct]!);
    }
  });
});

describe('word-order drills', () => {
  it('never start out solved and always use every tile', () => {
    for (const drill of drills) {
      for (const seed of ['a', 'b', 'c']) {
        const order = [...(drill.fixedStart ? [0] : []), ...mixedTiles(drill, seed)];
        expect([...order].sort((a, b) => a - b)).toEqual(drill.tiles.map((_, i) => i));
        expect([drill.id, checkOrder(drill, order)]).toEqual([drill.id, 'wrong']);
      }
    }
  });

  it('accept the solution and every listed alternative', () => {
    for (const drill of drills) {
      expect(checkOrder(drill, drill.tiles.map((_, i) => i))).toBe('right');
      for (const alternative of drill.alternatives) expect(checkOrder(drill, alternative)).toBe('alternative');
    }
  });

  it('accept the polite word in front and write the sentence with the right capitals', () => {
    const water = drills.find((drill) => drill.id === 'order-geben-wasser')!;
    const order = [3, 0, 1, 2, 4];
    expect(sentenceFrom(water, order)).toBe('Bitte geben Sie mir ein Glas Wasser!');
    expect(checkOrder(water, order)).toBe('alternative');
    // The verb at the end is still wrong.
    expect(checkOrder(water, [1, 2, 3, 4, 0])).toBe('wrong');
  });

  it('do not give away the first word of a question', () => {
    const question = drills.find((drill) => drill.rule === 'w-question')!;
    expect(tileLabels(question)[0]).toMatch(/^\p{Ll}/u);
    expect(solution(question)).toMatch(/^\p{Lu}.*\?$/u);
    expect(sentenceFrom(question, [1])).toMatch(/^\p{Lu}/u);
  });

  it('are mixed the same way after coming back', () => {
    expect(mixedTiles(drills[0]!, 'x')).toEqual(mixedTiles(drills[0]!, 'x'));
  });
});

describe('introduction', () => {
  const empty = { name: '', age: '', country: '', city: '', languages: '', job: '', hobby: '' };

  it('uses only the filled fields', () => {
    expect(introductionSentences(empty)).toEqual([]);
    expect(introductionSentences({ ...empty, name: ' Elif ', country: 'der Türkei' })).toEqual(['Ich heiße Elif.', 'Ich komme aus der Türkei.']);
  });

  it('uses the plural for several hobbies', () => {
    expect(introductionSentences({ ...empty, hobby: 'Kochen und Lesen' })).toEqual(['Meine Hobbys sind Kochen und Lesen.']);
    expect(introductionSentences({ ...empty, hobby: 'Kochen' })).toEqual(['Mein Hobby ist Kochen.']);
  });

  it('spells a name', () => {
    expect(spelled('Elif')).toBe('E – L – I – F');
    expect(spelled(' Weiß ')).toBe('W – E – I – ß');
  });
});

describe('spoken introduction', () => {
  const data = { name: 'Elif', age: '30', country: 'der Türkei', city: 'Berlin', languages: 'Türkisch und Englisch', job: 'Softwareentwicklerin', hobby: 'Kochen' };
  const verdicts = (said: string, from = data) => Object.fromEntries(checkIntroduction(from, said).map(({ key, verdict }) => [key, verdict]));
  const all = (verdict: string) => Object.fromEntries(Object.keys(data).map((key) => [key, verdict]));

  it('finds every sentence in text without full stops, as speech recognition writes it', () => {
    const said = 'ich heiße Elif ich bin 30 Jahre alt ich komme aus der Türkei ich wohne in Berlin ich spreche Türkisch und Englisch ich bin Software Entwicklerin von Beruf mein Hobby ist Kochen';
    expect(verdicts(said)).toEqual(all('good'));
    expect(checkIntroduction(data, said).filter(({ order }) => order)).toEqual([]);
  });

  it('finds its own sentences, and other right ways to say them in any order', () => {
    expect(verdicts(introductionSentences(data).join(' '))).toEqual(all('good'));
    const said = 'Mein Name ist Elif und ich koche gern. In Berlin wohne ich. Ich bin dreißig. Ich arbeite als Softwareentwicklerin. Ich spreche Englisch und Türkisch und ich komme aus der Türkei.';
    expect(verdicts(said)).toEqual(all('good'));
    expect(checkIntroduction(data, said).filter(({ order }) => order)).toEqual([]);
  });

  it('tells a different detail, a word alone and a missing sentence apart', () => {
    expect(verdicts('ich heiße Elis ich bin 13 Jahre alt ich wohne in Hamburg Kochen')).toEqual({
      name: 'detail', age: 'detail', country: 'missing', city: 'detail', languages: 'missing', job: 'missing', hobby: 'sentence',
    });
  });

  it('does not take the city from a sentence about something else', () => {
    expect(verdicts('ich komme aus Berlin ich wohne in Hamburg').city).not.toBe('good');
  });

  it('points out a word order that is surely wrong', () => {
    const order = (said: string, field: string) => checkIntroduction(data, said).find(({ key }) => key === field)?.order;
    expect(order('ich heiße Elif ich in Berlin wohne', 'city')).toEqual({ issue: 'verb-second', said: 'ich in Berlin wohne', suggestion: 'Ich wohne in Berlin.' });
    expect(order('ich gern koche', 'hobby')?.issue).toBe('verb-second');
    // Behind "weil" the verb stands at the end.
    expect(order('ich spreche Deutsch weil ich in Berlin wohne', 'city')).toBeUndefined();
  });

  it('only looks at the details that were written', () => {
    expect(verdicts('ich heiße Elif', { ...data, age: '', country: '', city: '', languages: '', job: '', hobby: '' })).toEqual({ name: 'good' });
  });
});
