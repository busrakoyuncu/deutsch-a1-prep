# Deutsch A1

Practice app for the German A1 exam (telc Deutsch A1 / Start Deutsch 1), explained in English. Everything is stored in the browser. There is no account and no server.

## Run it

```bash
nvm use
npm install
npm run dev
```

Then open http://localhost:5174. The port is fixed, because progress is stored per address.

| Command | What it does |
|---|---|
| `npm run check` | Type check, content check and unit tests: the quick check before a commit |
| `npm test` | Content check and unit tests |
| `npm run test:e2e` | Browser tests on laptop and phone size, with accessibility checks. Uses the installed Chrome. |
| `npm run audio` | Makes the recordings for new and changed listening exercises and speaking partners, see below |
| `npm run drills` | Makes the drills for numbers, times, dates and prices again (`content/a1/drills-numbers.json`) from `scripts/generate-drills.ts` |
| `npm run build` | Content check, type check and production build in `dist/` |

### On the phone, before the app is hosted

With laptop and phone in the same Wi-Fi at home:

```bash
npm run dev -- --host
```

Vite then prints a "Network" address such as `http://192.168.1.23:5174`. Open that address on the phone.

- The phone keeps its own progress. Settings can export the progress of one device and import it on the other.
- The microphone and the offline mode do not work this way: browsers allow both only on `localhost` or over HTTPS. Everything else works, and speaking answers can be typed.

## Where things are

- `DESIGN.md`: the design contract (colours, type, fields, the bars that show progress, every screen). The interface follows it.
- `content/a1/`: exercises as JSON. Every `.json` file in this folder is loaded, so a new file needs no entry anywhere; the file names only sort the content (`listening-h1.json`, `vocab-2.json`, `mock-3.json`). `lexicon.json` is the list of words the check accepts besides the vocabulary cards. `content/mocks.json`: which exercises make up each mock exam. `content/exams/`: format and scoring of telc and Goethe. `content/notes.json`: the short notes on every part page. `content/study/`: the study material of every part (`parts.json`), vocabulary topic (`vocab.json`) and grammar rule (`grammar.json`).
- `content/course/`: the topics of the Learn A1 tab, one file per topic, in the order of `order.json`. `src/content/course-schema.ts` is their shape, `scripts/check-course.ts` their rules. The most important one: an exercise may only ask for a German word that this topic or one before it has shown, because the readers start from zero. So a new topic, or one that moves, can make the check fail somewhere else.
- `content/course-more/`: what goes with the topics.
  - `dialogues.json`: one short conversation per topic. It may bring up to three new words, because every line stands there with its meaning.
  - `words.json`: the word list behind "tap a word", the search and "My words", each word with the forms the texts use. A new word in a topic or a conversation needs its entry here, and the check names the ones that are missing. Saved words are kept by their dictionary form, so changing one takes it out of the learner's list.
  - `exam.json`: which part, rule or word topic of the exam each topic belongs to. Both directions of the links come from it.
- `src/content/schema.ts`: the rules every exercise must follow. `npm run content:check` applies them and also checks answers, word order and vocabulary level.
- `content/civics/answers.json`: answers, topics and explanations for "Leben in Deutschland". The questions are separate, see below.
- `src/i18n/`: interface texts. A new language needs one JSON file and an entry in `index.ts`, plus its translations in the content files.

The code, from the logic up to the screens:

| Folder | What is in it |
|---|---|
| `src/core/` | Scoring, German checks, progress (`states.ts`: what counts as tried and as right) and spaced repetition. Plain functions with tests, no React. |
| `src/content/` | Loads the content files and checks them against the schema. |
| `src/db/` | What the browser stores. `records.ts` holds the shape of every stored answer, `local.ts` the small values, `progress.ts` the answers, `backup.ts` the file for another device. |
| `src/providers/` | Things that may come from outside later, such as feedback on a message. |
| `src/ui/` | Building blocks without knowledge of the exam: bar, row, button, field. |
| `src/features/` | One folder per screen: `start` (home), `part` (page of one exam part), `round` (a round of exercises and its end), `trainers` (one per kind of exercise), `mock` (the mock exam: its page, its sections, its result), `lid`, `guide`, `settings`. |
| `src/app/` | Addresses, the frame around the pages, and the page shown when something breaks. The app opens on Learn A1 (`/learn-a1`), the exam is at `/exam`. Every page is loaded when it is opened, and the others shortly after the start, so `App.tsx` must not import a page directly. `first-page.ts` says which file belongs to which address, and `scripts/preload-plugin.ts` uses it to fetch the first page together with the app. |

## Rules the code keeps

`src/rules.test.ts` runs with `npm test` and fails when one of these is broken:

- Every interface text in `en.json` is used somewhere.
- German is never restyled into another case.
- The first four folders never use the screen (`ui`, `features`, `app`), `ui` never uses a single screen, and nothing uses `app`. `core` stays free of React.

Words: a **part** is a piece of the exam, a **round** is one sitting of a few exercises, and every exercise is **open**, **tried** or **right**. The code uses the same words as the screen.

Storage: everything read from the browser's storage is checked against its shape first. A value the app cannot read counts as not there. An answer is noted in `localStorage` before it goes into the database, counts from that moment, and is written to the database again on every later start until it is there. The names in storage (`a1.session` and others) never change, because rounds begun earlier live under them. A mock exam that was begun is kept under `a1.mock`. Its answers go into the same log as all others, marked with the sitting they belong to, and the results of finished mock exams are read from that log, so they move to another device with the progress file.

## Rules for content

- All exercises are original. They copy the format of the exam, never its texts.
- A mock exam is a whole exam of its own. Its exercises are in `content/a1/mock-1.json` and so on, marked `"pool": "mock"`, and never come up in practice. `content/mocks.json` lists them part by part, and the check makes sure every part is worth exactly its points. To add one: write the file, add an entry to `mocks.json`, run `npm run audio`.
- New content is written in its own file and checked alone, before its words are on the list and before it has recordings: `CONTENT_DRAFT=<folder> CONTENT_ONLY=<file>.json npm run content:check`. Every `.txt` file in the folder is a list of extra words to accept, one per line, and a `mocks.json` there adds mock exams. Problems come with the id of their exercise. When the file is clean: read the German again, move the words that belong to A1 into `content/a1/lexicon.json` (small letters, sorted), run `npm run audio`, then `npm test` without the two settings.
- A practice form comes back with other details, so that it cannot be answered from memory. The first time it is shown as written. After that `src/core/variants.ts` makes its text from the number of earlier answers: the same number always gives the same text, and the exercise keeps its id, so progress counts it as before. What may change stands in the form's `vary` part: names, streets and towns from the lists in `content/form-pools.json`, dates, numbers, phone numbers, and whole sentences that give a field another answer. When the explanation names a detail that changes, `vary` has an explanation of its own with gaps for the new details. The check reads every change on its own and forty texts of each form, and holds them to the rules of the first text: five fields, every answer found in the text and marked right, no answer right in two fields, at least two new answers, only known words. To read them yourself: `npm run content:check -- --variants form-hotel` (or `all`). Forms of a mock exam never change.
- The drills for numbers, clock times, dates and prices follow fixed patterns, so `scripts/generate-drills.ts` works them out with the same code that reads numbers aloud in the recordings. Change the lists there and run `npm run drills`, never the file itself. A test compares the two.
- The official "Leben in Deutschland" questions are not in this repository. They stay in `content/lid/`, which git ignores, until their reuse is cleared.

## Recordings

The listening exercises are in `content/a1/listening.json` and the other `listening-….json` files, their recordings in `content/a1/audio/`. The partner in the speaking exercises (`content/a1/speaking.json` and the other `speaking-….json` files) has one short recording for every line, named after the card: `p2-bus.r0.mp3` for a reply, `p2-bus.q.mp3` for the partner's own turn. The exercises of the mock exams (`content/a1/mock-1.json` and so on) get their recordings the same way. The recordings are in git, so you only need this section to change or add some.

1. Edit a listening file, a speaking file or the file of a mock exam.
2. Run `npm run audio`. It makes only new and changed recordings, and removes the ones no exercise uses any more.
3. Run `npm test`. It fails when a recording is missing or older than its text.

The speech program [Piper](https://github.com/OHF-Voice/piper1-gpl) runs on your own computer. It needs `ffmpeg`, Python 3 and about 350 MB in `.audio/`, which git ignores:

```bash
python3 -m venv .audio/venv
.audio/venv/bin/pip install piper-tts==1.9.2
.audio/venv/bin/python -m piper_tts.download_voices --download-dir .audio/voices de_DE-thorsten-medium de_DE-kerstin-medium de_DE-mls-medium
```

`scripts/audio-jobs.ts` says which voice, pace and pitch each speaker has. `src/core/german/spoken.ts` writes out numbers, times and prices, because the program reads many of them wrong.

| Speakers | Voice | Licence |
|---|---|---|
| `w1`, `w2` | Kerstin | CC0 |
| `m1`, `m2` | Thorsten | CC0 |
| `w3`, `m3` | Multilingual LibriSpeech, speakers 3244 and 13494 | CC BY 4.0, credited in the settings |

## Without internet

The built app works without a connection once it has been opened: `npm run build` adds a service worker (`dist/sw.js`, made from `scripts/service-worker.js` by `scripts/offline-plugin.ts`) that keeps the pages, scripts, fonts and content on the device. A recording is kept when it is first heard, and "Keep all recordings" in the settings fetches them all at once.

- It needs an address that starts with `https`, or `localhost`. `npm run dev` has no service worker, so that the pages never come from an old copy while you work; the settings say so there.
- Every build gets a version from its files. A new version is fetched in the background and takes over at the next start of the app, never in the middle of an exercise. Recordings that no exercise uses any more are removed then.
- `tests/e2e/offline.spec.ts` builds the app, keeps the recordings, cuts the connection and plays one. All other browser tests run without the service worker.
- The app icons in `public/` are drawn from `public/icon.svg`: `npx tsx scripts/make-icons.ts`.

## Putting it online

`vercel.json` has everything Vercel needs: the build command, `dist` as the folder, every address of the app leading to `index.html`, long caching for `/assets/`, and a few security headers. No environment variables are needed.

- Import the GitHub repository instead of uploading a build from your own computer. The repository does not have `content/lid/`, so the official questions stay out, and the third tab shows only the facts about the test.
- Progress belongs to one address in one browser. To take it along, use "Save progress as a file" in the settings of the old address and open the file at the new one.

## Speaking with the microphone

All three speaking parts use the browser's own speech recognition (`src/providers/dictation.ts`) to turn the voice into text. The checks then work on that text, so typing does the same job: `src/core/speaking.ts` for the cards of parts 2 and 3 (`SpeakingTrainer.tsx`), `checkIntroduction` in `src/core/introduction.ts` for the introduction, which is compared with the learner's own sentences.

- Chrome and Safari have it. In Chrome the sound goes to Google. The app says so before the first use and in the settings, and keeps only the text.
- A browser asks for the microphone only on `localhost` or over HTTPS. On a phone the app therefore needs HTTPS hosting before the microphone works there.
- A computer listens until it is stopped. Many phones send no text that way, so on a touch screen it hears one sentence at a time and stops by itself. It also gives up when a phone hears a voice and sends nothing, and says so.
- An iPhone needs Dictation turned on in its settings. Every browser on it uses Apple's recognition.
- Firefox has no speech recognition. The exercise then asks to say the sentence aloud and type it.
- The browser tests cannot use a real microphone. `tests/e2e/speaking.spec.ts` puts a small stand-in in its place, so the path from a heard sentence to the points is tested, the recognition itself is not.

## Learn A1

The first tab explains all of A1 from the alphabet on, 26 topics for A1.1 and 26 for A1.2, each with exercises. `src/core/writing.ts` judges what is typed and says where to look; it knows only the accepted answers in the file, so another good sentence has to be added there. Answers are kept like all others (`track: "course"`), so they are in the exported file and go with "Start from zero", but they never change the exam progress. Without a German voice on the device, "Listen and write" shows the sentence until typing starts.

Beside the topics there are:
- **Mixed review** (`src/core/review.ts`): exercises that were answered before, the ones whose last answer was wrong first, then those not seen for the longest time, with the topics taking turns. Nothing is ever due. Its answers are kept, and a topic never loses its check.
- **My words**: kept in the browser as `a1.words`, part of the progress file and of "Start from zero". Practising them is not noted.
- **Search** (`src/core/dictionary.ts`): topics and words, German with or without its dots, and English.
- **A short conversation** on every topic page: to hear, and to take one of the two parts. It does not count.

## Leben in Deutschland

The questions come from the BAMF catalogue of 7 May 2025: 300 general ones and 10 for Berlin. **`content/lid/` is not in git, so a fresh clone does not have it.** Keep your own copy of the folder: the translations in it were written by hand and no script can create them again.

```
content/lid/questions.json   German text, English translation, picture descriptions
content/lid/pictures/*.webp  the 13 pictures
```

To use the questions on another computer, copy the folder into `content/`. Without it everything else works, and the tab shows only the facts about the test. `npm test` says whether the questions were found and checks them against `content/civics/answers.json`.

`npm run build` puts the questions into `dist/`. Ask BAMF before you publish a build with them. Some photos belong to others.

## Design skills

The Claude Code skills used for the interface are not in git. To install them:

```bash
npx skills add emilkowalski/skills
npx skills add Leonxlnx/taste-skill
```
