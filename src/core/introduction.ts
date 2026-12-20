/** The words on the card of speaking part 1, in the order of the exam. */
export const introductionCard = ['Name?', 'Alter?', 'Land?', 'Wohnort?', 'Sprachen?', 'Beruf?', 'Hobby?'] as const;

export interface IntroductionData {
  name: string;
  age: string;
  country: string;
  city: string;
  languages: string;
  job: string;
  hobby: string;
}

/** Builds the sentences for "sich vorstellen" from the filled fields, in the order the exam card lists them. */
export function introductionSentences(data: IntroductionData): string[] {
  const value = (key: keyof IntroductionData) => data[key].trim().replace(/[.]+$/, '');
  const several = /,|\bund\b/.test(value('hobby'));
  const sentences: [keyof IntroductionData, string][] = [
    ['name', `Ich heiße ${value('name')}.`],
    ['age', `Ich bin ${value('age')} Jahre alt.`],
    ['country', `Ich komme aus ${value('country')}.`],
    ['city', `Ich wohne in ${value('city')}.`],
    ['languages', `Ich spreche ${value('languages')}.`],
    ['job', `Ich bin ${value('job')} von Beruf.`],
    ['hobby', several ? `Meine Hobbys sind ${value('hobby')}.` : `Mein Hobby ist ${value('hobby')}.`],
  ];
  return sentences.filter(([key]) => value(key) !== '').map(([, sentence]) => sentence);
}

/** "Elif" becomes "E – L – I – F". Letters outside the German alphabet stay as they are, and "ß" stays one letter instead of turning into "SS". */
export const spelled = (word: string): string =>
  [...word.trim()].filter((letter) => letter !== ' ').map((letter) => (letter === 'ß' ? letter : letter.toLocaleUpperCase('de'))).join(' – ');
