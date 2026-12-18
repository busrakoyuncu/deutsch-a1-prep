import { describe, expect, it } from 'vitest';
import { exercises } from '@/content/loader';
import type { DrillOrder } from '@/content/schema';
import { checkOrder, mixedTiles, sentenceFrom, solution, tileLabels } from './drill';
import { introductionSentences, spelled } from './introduction';

const drills = exercises.filter((item): item is DrillOrder => item.type === 'drill_order');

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
