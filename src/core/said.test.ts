import { describe, expect, it } from 'vitest';
import { saidAs } from './speaking';

describe('a sentence that was said', () => {
  it('may have numbers as digits, the way a speech program writes them', () => {
    expect(saidAs('das macht 12 Euro', 'Das macht zwölf Euro.')).toBe(true);
    expect(saidAs('Meine Nummer ist 2470', 'Meine Nummer ist zwei, vier, sieben, null.')).toBe(true);
    expect(saidAs('700 Euro und die Nebenkosten', 'Siebenhundert Euro und die Nebenkosten.')).toBe(true);
    expect(saidAs('Das macht 13 Euro', 'Das macht zwölf Euro.')).toBe(false);
  });
  it('needs every word in its place', () => {
    expect(saidAs('ich koche nie', 'Nein, ich koche nie.')).toBe(false);
    expect(saidAs('schoen', 'Schön!')).toBe(true);
    expect(saidAs('', 'Ja!')).toBe(false);
  });
});
