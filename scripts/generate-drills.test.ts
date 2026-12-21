import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { numberDrills, numberDrillsFile } from './generate-drills';

describe('the drills for numbers, times, dates and prices', () => {
  it('are in the content file exactly as the code makes them', () => {
    expect(readFileSync(join(import.meta.dirname, '..', 'content/a1/drills-numbers.json'), 'utf8')).toBe(numberDrillsFile);
  });
  it('have three different options and the right one in changing places', () => {
    for (const drill of numberDrills) expect(new Set(drill.options).size, drill.id).toBe(3);
    expect(new Set(numberDrills.map((drill) => drill.correct))).toEqual(new Set([0, 1, 2]));
    expect(new Set(numberDrills.map((drill) => drill.id)).size).toBe(numberDrills.length);
  });
  it('say the times and dates the German way', () => {
    const right = (id: string) => {
      const drill = numberDrills.find((one) => one.id === id)!;
      return drill.options[drill.correct];
    };
    expect(right('num-uhr-12-30')).toBe('12:30');
    expect(numberDrills.find((one) => one.id === 'num-uhr-12-30')!.prompt.en).toContain('Es ist halb eins.');
    expect(right('num-uhr-3-30')).toBe('Es ist halb vier.');
    expect(right('num-uhr-8-45')).toBe('Es ist Viertel vor neun.');
    expect(right('num-datum-1')).toBe('ersten');
    expect(right('num-datum-7')).toBe('siebte');
    expect(right('num-datum-20')).toBe('zwanzigsten');
    expect(right('num-datum-31')).toBe('einunddreißigsten');
    expect(right('num-preis-2-50')).toBe('zwei Euro fünfzig');
    expect(right('num-zeit-14-35')).toBe('vierzehn Uhr fünfunddreißig');
  });
});
