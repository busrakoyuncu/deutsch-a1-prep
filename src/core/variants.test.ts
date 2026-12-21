import { describe, expect, it } from 'vitest';
import type { FormExercise, FormField, FormPools, FormSlot } from '../content/schema';
import { checkForm } from './form';
import { answersChanged, singleChanges, variantOf, variantProblems } from './variants';

const t = { en: '-' };
const open = (id: string, kind: FormField['kind'], accepted: string[], evidence: string, options?: string[]): FormField => ({ id, label: id, meaning: t, kind, accepted, evidence, options });

const pools: FormPools = {
  vornamen: ['Elif', 'Zeynep', 'Selin', 'Merve'],
  strassen: [['Lindenstraße', 'Lindenstr.'], ['Parkstraße', 'Parkstr.'], ['Seestraße', 'Seestr.']],
  staedte: [['Berlin', '10969', '030'], ['Hamburg', '20357', '040'], ['Köln', '50667', '0221']],
};

const base: FormExercise = {
  id: 'form-test', type: 'form', track: 'a1', level: 'A1', examPart: 'S1', topic: 'lernen', tags: [], difficulty: 1, pool: 'practice', reviewStatus: 'draft',
  title: 'Test', formTitle: 'Anmeldung', explanation: t,
  situation:
    'Ihre Freundin Elif Kaya wohnt in der Lindenstraße 24 in 10969 Berlin. Sie ist am 5. März 1994 geboren. Elif kommt mit ihren zwei Kindern. Sie möchte bar bezahlen. Der Kurs ist vom 12. Juli bis zum 16. Juli. Ihre Nummer ist 030 4567812.',
  fields: [
    { id: 'vorname', label: 'Vorname', meaning: t, kind: 'text', given: 'Elif' },
    open('geburt', 'date', ['5.3.1994'], 'am 5. März 1994'),
    open('strasse', 'text', ['Lindenstraße 24', 'Lindenstr. 24'], 'Lindenstraße 24'),
    open('plz', 'number', ['10969'], '10969'),
    open('personen', 'number', ['3', 'drei'], 'mit ihren zwei Kindern'),
    open('zahlung', 'choice', ['bar'], 'bar bezahlen', ['bar', 'Karte']),
  ],
};

const withSlots = (slots: FormSlot[], explanation?: string, more: Partial<FormExercise> = {}): FormExercise => ({ ...base, ...more, vary: { slots, ...(explanation && { explanation: { en: explanation } }) } });
const answer = (form: FormExercise, id: string) => form.fields.find((field) => field.id === id)?.accepted;
const given = (form: FormExercise, id: string) => form.fields.find((field) => field.id === id)?.given;
/** The forms the app would show the first thirty times a form comes back. */
const shown = (form: FormExercise) => Array.from({ length: 30 }, (_, i) => variantOf(form, i + 1, pools));

describe('a form that comes back', () => {
  const name = withSlots([{ swap: 'Elif', from: 'vornamen' }]);

  it('is the form as written the first time, and when nothing may change', () => {
    expect(variantOf(name, 0, pools)).toBe(name);
    expect(variantOf(base, 3, pools)).toBe(base);
  });

  it('gives the same text for the same time, so a round that was left can go on', () => {
    expect(variantOf(name, 4, pools)).toEqual(variantOf(name, 4, pools));
  });

  it('always changes something, and not always into the same thing', () => {
    const texts = shown(name).map((form) => form.situation);
    expect(texts.every((text) => text !== base.situation)).toBe(true);
    expect(new Set(texts).size).toBeGreaterThan(1);
  });

  it('puts a new name everywhere the old one stood', () => {
    for (const form of shown(name)) {
      const first = given(form, 'vorname')!;
      expect(pools.vornamen).toContain(first);
      expect(form.situation).toContain(`Ihre Freundin ${first} Kaya`);
      expect(form.situation).toContain(`${first} kommt mit`);
      expect(form.situation).not.toContain('Elif');
    }
  });

  it('keeps the same id, so progress counts the same exercise', () => {
    expect(shown(name).every((form) => form.id === base.id)).toBe(true);
  });
});

describe('what a slot changes', () => {
  it('swaps texts that belong together, and leaves out a column marked null', () => {
    const form = withSlots([{ swap: ['Lindenstraße', 'Lindenstr.'], from: 'strassen' }, { swap: ['Berlin', '10969', null], from: 'staedte' }]);
    for (const variant of shown(form)) {
      const [long, short] = answer(variant, 'strasse')!;
      const street = pools.strassen!.find((entry) => entry[0] === long!.replace(' 24', ''))!;
      expect(short).toBe(`${street[1]} 24`);
      expect(variant.situation).toContain(`in der ${long}`);
      const city = pools.staedte!.find((entry) => variant.situation.includes(`${entry[1]} ${entry[0]}.`));
      expect(city).toBeDefined();
      expect(answer(variant, 'plz')).toEqual([city![1]]);
      // The area code was not asked for, so the phone number stays.
      expect(variant.situation).toContain('030 4567812');
    }
  });

  it('gives a field a new answer when a sentence says something else', () => {
    const form = withSlots([{ swap: ['bar bezahlen'], with: [{ to: 'mit Karte bezahlen', set: { zahlung: ['Karte'] } }] }, { swap: 'Elif', from: 'vornamen' }]);
    const variants = shown(form);
    const card = variants.filter((variant) => variant.situation.includes('mit Karte bezahlen'));
    const cash = variants.filter((variant) => variant.situation.includes('bar bezahlen'));
    // The sentence as written is one of the choices.
    expect(card.length).toBeGreaterThan(0);
    expect(cash.length).toBeGreaterThan(0);
    for (const variant of card) {
      expect(answer(variant, 'zahlung')).toEqual(['Karte']);
      expect(variant.fields.find((field) => field.id === 'zahlung')!.evidence).toBe('mit Karte bezahlen');
    }
    for (const variant of cash) expect(answer(variant, 'zahlung')).toEqual(['bar']);
  });

  it('changes a number where it stands as a word, and the answer that follows from it', () => {
    const form = withSlots([{ count: 2, min: 2, max: 5, at: ['ihren zwei Kindern'], fields: { personen: 1 } }]);
    const words = ['', '', 'zwei', 'drei', 'vier', 'fünf', 'sechs'];
    const seen = new Set<number>();
    for (const variant of shown(form)) {
      const people = Number(answer(variant, 'personen')![0]);
      seen.add(people);
      expect(variant.situation).toContain(`mit ihren ${words[people - 1]} Kindern`);
      expect(answer(variant, 'personen')).toEqual([String(people), words[people]]);
      expect(variant.fields.find((field) => field.id === 'personen')!.evidence).toBe(`mit ihren ${words[people - 1]} Kindern`);
      // No other number in the text was touched.
      expect(variant.situation).toContain('Lindenstraße 24 in 10969 Berlin');
    }
    expect([...seen].sort()).toEqual([4, 5, 6]);
  });

  it('changes a number that stands as digits, in steps, and keeps a capital letter', () => {
    const form = withSlots([{ count: 24, min: 4, max: 44, step: 10, at: ['Lindenstraße 24'], fields: { strasse: 0 } }], undefined, {
      situation: `${base.situation} Zwei Freunde warten.`,
    });
    const two = withSlots([{ count: 2, min: 2, max: 4, at: ['Zwei Freunde'] }, { swap: 'Elif', from: 'vornamen' }], undefined, { situation: `${base.situation} Zwei Freunde warten.` });
    for (const variant of shown(form)) {
      const number = /Lindenstraße (\d+) in/.exec(variant.situation)![1];
      expect(['4', '14', '34', '44']).toContain(number);
      expect(answer(variant, 'strasse')).toEqual([`Lindenstraße ${number}`, `Lindenstr. ${number}`]);
    }
    expect(shown(two).some((variant) => /(Drei|Vier) Freunde warten/.test(variant.situation))).toBe(true);
    expect(shown(two).every((variant) => !/(drei|vier) Freunde/.test(variant.situation))).toBe(true);
  });

  it('moves a date in the text and in the answer, never past the 28th', () => {
    const form = withSlots([{ date: '5.3.1994', years: 3 }]);
    for (const variant of shown(form)) {
      const [date] = answer(variant, 'geburt')!;
      const [day, month, year] = date!.split('.').map(Number);
      expect(day).toBeGreaterThanOrEqual(1);
      expect(day).toBeLessThanOrEqual(28);
      expect(year).toBeGreaterThanOrEqual(1991);
      expect(year).toBeLessThanOrEqual(1997);
      const said = /am (\d+)\. (\p{L}+) (\d{4}) geboren/u.exec(variant.situation)!;
      expect([Number(said[1]), Number(said[3])]).toEqual([day, year]);
      expect(month).toBeGreaterThanOrEqual(1);
      expect(checkForm(variant, { geburt: date! }).find((result) => result.fieldId === 'geburt')!.correct).toBe(true);
    }
  });

  it('keeps two dates as far apart as they were, in the same month', () => {
    const form = withSlots([{ date: ['12.7.', '16.7.'] }]);
    for (const variant of shown(form)) {
      const found = /vom (\d+)\. (\p{L}+) bis zum (\d+)\. (\p{L}+)\./u.exec(variant.situation)!;
      expect(Number(found[3]) - Number(found[1])).toBe(4);
      expect(found[4]).toBe(found[2]);
      expect(Number(found[3])).toBeLessThanOrEqual(28);
    }
  });

  it('keeps the month when the text depends on it', () => {
    const form = withSlots([{ date: ['12.7.', '16.7.'], month: false }]);
    expect(shown(form).every((variant) => /vom \d+\. Juli bis zum \d+\. Juli\./.test(variant.situation))).toBe(true);
  });

  it('keeps the day when only that day makes sense', () => {
    const form = withSlots([{ date: '5.3.1994', day: false }]);
    const said = shown(form).map((variant) => /am (5\. \p{L}+ 1994) geboren/u.exec(variant.situation)?.[1]);
    expect(said.every((date) => date !== undefined && date !== '5. März 1994')).toBe(true);
    expect(new Set(said).size).toBeGreaterThan(3);
  });

  it('changes a phone number but not its area code', () => {
    const form = withSlots([{ phone: '030 4567812' }]);
    for (const variant of shown(form)) {
      const number = /Ihre Nummer ist (030 \d{7})\./.exec(variant.situation);
      expect(number).not.toBeNull();
      expect(number![1]).not.toBe('030 4567812');
    }
  });

  it('does not let one change reach into what another one wrote', () => {
    // "zwei" is in the swapped sentence and is a number of its own elsewhere.
    const form = withSlots(
      [{ swap: ['bar bezahlen'], with: [{ to: 'in zwei Teilen bezahlen', set: { zahlung: ['Karte'] } }] }, { count: 2, min: 2, max: 4, at: ['ihren zwei Kindern'], fields: { personen: 1 } }],
    );
    for (const variant of shown(form)) {
      if (variant.situation.includes('Teilen')) expect(variant.situation).toContain('in zwei Teilen bezahlen');
    }
  });
});

describe('the sentence that explains a changed form', () => {
  it('names the new details', () => {
    const form = withSlots(
      [{ id: 'name', swap: 'Elif', from: 'vornamen' }, { id: 'kinder', count: 2, min: 2, max: 5, at: ['ihren zwei Kindern'], fields: { personen: 1 } }],
      '{name} + {kinder} children ({kinder:wort} Kinder) = {=personen}.',
    );
    const words = ['', '', 'zwei', 'drei', 'vier', 'fünf'];
    for (const variant of shown(form)) {
      const people = Number(answer(variant, 'personen')![0]);
      expect(variant.explanation.en).toBe(`${given(variant, 'vorname')} + ${people - 1} children (${words[people - 1]} Kinder) = ${people}.`);
    }
  });

  it('stays as it was when the form has no sentence for changed details', () => {
    const form = withSlots([{ swap: 'Elif', from: 'vornamen' }]);
    expect(shown(form).every((variant) => variant.explanation === base.explanation)).toBe(true);
  });
});

describe('a changed form that would not work', () => {
  it('is never shown: no answer may be right in two fields', () => {
    // Three people and house number 3 would make "3" right twice.
    const form = withSlots([{ count: 24, min: 3, max: 4, at: ['Lindenstraße 24'], fields: { strasse: 0 } }, { swap: 'Elif', from: 'vornamen' }], undefined, {
      fields: base.fields.map((field) => (field.id === 'strasse' ? open('strasse', 'number', ['24'], 'Lindenstraße 24') : field)),
    });
    for (const variant of shown(form)) expect(answer(variant, 'strasse')).not.toEqual(['3']);
  });

  it('falls back to the form as written when nothing else works', () => {
    const form = withSlots([{ count: 24, min: 3, max: 24, step: 21, at: ['Lindenstraße 24'], fields: { strasse: 0 } }], undefined, {
      fields: base.fields.map((field) => (field.id === 'strasse' ? open('strasse', 'number', ['24'], 'Lindenstraße 24') : field)),
    });
    expect(shown(form).every((variant) => variant === form)).toBe(true);
  });
});

describe('a changed form has to be read again', () => {
  it('has at least two new answers when the form allows it', () => {
    const form = withSlots([
      { swap: 'Elif', from: 'vornamen' },
      { swap: ['bar bezahlen'], with: [{ to: 'mit Karte bezahlen', set: { zahlung: ['Karte'] } }] },
      { swap: ['Lindenstraße', 'Lindenstr.'], from: 'strassen' },
      { count: 2, min: 2, max: 3, at: ['ihren zwei Kindern'], fields: { personen: 1 } },
    ]);
    for (const variant of shown(form)) expect(answersChanged(form, variant)).toBeGreaterThanOrEqual(2);
  });

  it('still changes what it can when only one answer may change', () => {
    const form = withSlots([{ swap: ['bar bezahlen'], with: [{ to: 'mit Karte bezahlen', set: { zahlung: ['Karte'] } }] }]);
    for (const variant of shown(form)) expect(answersChanged(form, variant)).toBe(1);
  });
});

describe('every single change of a form', () => {
  it('lists each option of a swap, both ends of a number, dates and a phone number', () => {
    const form = withSlots([
      { swap: 'Elif', from: 'vornamen' },
      { swap: ['bar bezahlen'], with: [{ to: 'mit Karte bezahlen', set: { zahlung: ['Karte'] } }] },
      { count: 2, min: 2, max: 5, at: ['ihren zwei Kindern'], fields: { personen: 1 } },
      { date: '5.3.1994' },
      { phone: '030 4567812' },
    ]);
    const all = singleChanges(form, pools);
    expect(all.map((one) => one.what).slice(0, 6)).toEqual(['"Elif" → "Zeynep"', '"Elif" → "Selin"', '"Elif" → "Merve"', '"bar bezahlen" → "mit Karte bezahlen"', '2 → 3', '2 → 5']);
    expect(all).toHaveLength(10);
    // Each one changes one thing only.
    expect(all[3]!.form.situation).toBe(base.situation.replace('bar bezahlen', 'mit Karte bezahlen'));
    expect(all[5]!.form.situation).toBe(base.situation.replace('zwei Kindern', 'fünf Kindern'));
  });

  it('leaves out a name that the text has already', () => {
    const form = withSlots([{ swap: 'Elif', from: 'vornamen' }], undefined, { situation: `${base.situation} Ihre Schwester heißt Selin.` });
    expect(singleChanges(form, pools).map((one) => one.what)).toEqual(['"Elif" → "Zeynep"', '"Elif" → "Merve"']);
  });
});

describe('checking how a form says it may change', () => {
  const problems = (slots: FormSlot[], explanation?: string, more: Partial<FormExercise> = {}) => variantProblems(withSlots(slots, explanation, more), pools);

  it('finds nothing wrong with a careful form', () => {
    expect(
      problems([
        { swap: 'Elif', from: 'vornamen' },
        { swap: ['Lindenstraße', 'Lindenstr.'], from: 'strassen' },
        { count: 24, min: 2, max: 98, at: ['Lindenstraße 24'], fields: { strasse: 0 } },
        { swap: ['Berlin', '10969', null], from: 'staedte' },
        { date: '5.3.1994', years: 3 },
        { date: ['12.7.', '16.7.'] },
        { phone: '030 4567812' },
        { swap: ['bar bezahlen'], with: [{ to: 'mit Karte bezahlen', set: { zahlung: ['Karte'] } }] },
      ]),
    ).toEqual([]);
    expect(variantProblems(base, pools)).toEqual([]);
  });

  it.each<[string, FormSlot[], RegExp]>([
    ['a text that is not in the form', [{ swap: 'Aylin', from: 'vornamen' }], /"Aylin" is not in the form/],
    ['a pool that does not exist', [{ swap: 'Elif', from: 'nachnamen' }], /no pool "nachnamen"/],
    ['an option with too few texts', [{ swap: ['Lindenstraße', 'Lindenstr.'], with: ['Parkstraße'] }], /does not give a text for each/],
    ['an answer that is not an option', [{ swap: ['bar bezahlen'], with: [{ to: 'später bezahlen', set: { zahlung: ['später'] } }] }], /not an option/],
    ['a new answer for a printed field', [{ swap: ['bar bezahlen'], with: [{ to: 'mit Karte bezahlen', set: { vorname: ['Karte'] } }] }], /not a field to fill in/],
    ['something that is not a date', [{ date: '5. März' }], /is not a date/],
    ['a date that is not in the form', [{ date: '6.3.1994' }], /the date 6\.3\.1994 is not in the form/],
    ['linked dates in two months', [{ date: ['5.3.1994', '12.7.'] }], /same month/],
    ['a date that may not change at all', [{ date: '12.7.', day: false, month: false }], /nothing to change into/],
    ['a number outside its range', [{ count: 24, min: 30, max: 40, at: ['Lindenstraße 24'] }], /24 is not one of the numbers from 30 to 40/],
    ['a place that does not have the number', [{ count: 24, min: 2, max: 98, at: ['in 10969 Berlin'] }], /does not have the number 24/],
    ['a field that does not have the number', [{ count: 24, min: 2, max: 98, at: ['Lindenstraße 24'], fields: { plz: 0 } }], /field "plz" does not have the number 24/],
    ['a phone number that is not in the text', [{ phone: '030 1111111' }], /phone number 030 1111111 is not in the text/],
    ['two slots with one id', [{ id: 'a', swap: 'Elif', from: 'vornamen' }, { id: 'a', phone: '030 4567812' }], /same id/],
    [
      'a sentence with a detail in it that changes on its own',
      [{ swap: ['Elif kommt mit ihren zwei Kindern'], with: ['Elif kommt allein'] }, { swap: 'Elif', from: 'vornamen' }],
      /has "Elif" in it, which changes on its own/,
    ],
  ])('finds %s', (_, slots, message) => {
    expect(problems(slots).join('\n')).toMatch(message);
  });

  it('finds a name that would stay behind inside a longer word', () => {
    expect(problems([{ swap: 'Berlin', with: ['Hamburg'] }], undefined, { situation: `${base.situation} Sie mag das Berliner Wetter.` }).join('\n')).toMatch(/"Berlin" is also part of "Berliner"/);
  });

  it('wants an explanation of its own when the first one names what changes', () => {
    const named = { explanation: { en: 'Elif and two children are three people.' } };
    expect(problems([{ swap: 'Elif', from: 'vornamen' }], undefined, named).join('\n')).toMatch(/the explanation names "Elif", which changes/);
    expect(problems([{ id: 'name', swap: 'Elif', from: 'vornamen' }], '{name} and two children are three people.', named)).toEqual([]);
  });

  it('finds a gap in the explanation that nothing fills', () => {
    expect(problems([{ id: 'name', swap: 'Elif', from: 'vornamen' }], '{vorname} has {=kinder} children.').join('\n')).toMatch(/names \{vorname\}.*\n.*names \{=kinder\}/);
  });
});
