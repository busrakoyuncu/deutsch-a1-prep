/** Finite forms of common A1 verbs. Used to find the verb in a learner's sentence, not to teach conjugation. */
const regular = [
  'arbeiten', 'antworten', 'besuchen', 'bezahlen', 'brauchen', 'buchen', 'danken', 'duschen', 'feiern', 'fragen', 'frühstücken', 'gehören',
  'glauben', 'holen', 'hören', 'joggen', 'kaufen', 'kochen', 'kosten', 'leben', 'legen', 'leihen', 'lernen', 'lieben', 'machen', 'mieten',
  'parken', 'putzen', 'rauchen', 'reisen', 'reparieren', 'sagen', 'schicken', 'schwimmen', 'spielen', 'studieren', 'suchen', 'tanzen',
  'telefonieren', 'trinken', 'verkaufen', 'verstehen', 'warten', 'wandern', 'wohnen', 'zahlen', 'zeigen', 'bringen', 'kommen', 'gehen',
  'schreiben', 'bleiben', 'finden', 'beginnen', 'bekommen', 'stehen', 'liegen', 'sitzen', 'singen', 'ziehen', 'bedeuten', 'erklären',
  'wünschen', 'freuen', 'treffen', 'öffnen', 'schließen', 'heißen', 'bitten', 'bestellen', 'probieren', 'grillen', 'malen', 'stellen', 'rufen',
  'buchstabieren', 'kennen', 'denken', 'unterrichten', 'mögen', 'passen', 'dauern', 'reservieren', 'anmelden', 'melden', 'fehlen', 'schmecken',
  'drücken', 'enden', 'steigen', 'landen', 'scheinen', 'regnen', 'schneien', 'funktionieren', 'backen',
];

const irregular = `
bin bist ist sind seid war warst waren wart
habe hast hat haben habt hatte hattest hatten hattet hätte hättest hätten hättet
werde wirst wird werden werdet
kann kannst können könnt könnte könnten könntest könntet
muss musst müssen müsst
will willst wollen wollt wollte wollten
möchte möchtest möchten möchtet mag magst mögen mögt
darf darfst dürfen dürft soll sollst sollen sollt
fahre fährst fährt fahren fahrt esse isst essen esst lese liest lesen lest
nehme nimmst nimmt nehmen nehmt sehe siehst sieht sehen seht spreche sprichst spricht sprechen sprecht
gebe gibst gibt geben gebt treffe triffst trifft trefft helfe hilfst hilft helfen helft
schlafe schläfst schläft schlafen schlaft laufe läufst läuft laufen lauft
weiß weißt wissen wisst heiße heißt tue tut tun vergesse vergisst vergessen
trage trägst trägt tragen empfehle empfiehlt gefällt gefallen
schließe schließt sitze sitzt putze putzt tanze tanzt reise reist wünsche wünscht dusche duscht
`.trim().split(/\s+/);

const modalForms = 'kann kannst können könnt könnte könnten könntest könntet muss musst müssen müsst will willst wollen wollt möchte möchtest möchten möchtet darf darfst dürfen dürft soll sollst sollen sollt'.split(' ');

function conjugate(infinitive: string): string[] {
  const stem = infinitive.replace(/e?n$/, '');
  const needsE = /[td]$/.test(stem) || /(chn|ffn|tm)$/.test(stem);
  const e = needsE ? 'e' : '';
  const st = /[sßzx]$/.test(stem) ? 't' : `${e}st`;
  return [`${stem}e`, `${stem}${st}`, `${stem}${e}t`, infinitive];
}

export const finiteForms: ReadonlySet<string> = new Set([...regular.flatMap(conjugate), ...irregular]);
export const modals: ReadonlySet<string> = new Set(modalForms);
export const infinitives: ReadonlySet<string> = new Set([
  ...regular,
  ...'sein haben werden fahren essen lesen nehmen sehen sprechen geben helfen schlafen laufen wissen tun vergessen tragen einkaufen anrufen mitkommen mitbringen abholen aufstehen fernsehen ankommen abfahren aufräumen ausgehen anfangen kennenlernen'.split(' '),
]);
