# Deutsch A1

Practice app for the German A1 exam (telc Deutsch A1 / Start Deutsch 1), explained in English. Everything is stored in the browser. There is no account and no server.

## Run it

```bash
nvm use
npm install
npm run dev
```

Then open http://localhost:5173.

| Command | What it does |
|---|---|
| `npm test` | Content check and unit tests |
| `npm run test:e2e` | Browser tests on laptop and phone size, with accessibility checks. Uses the installed Chrome. |
| `npm run audio` | Makes the recordings for new and changed listening exercises, see below |
| `npm run build` | Content check, type check and production build in `dist/` |

## Where things are

- `DESIGN.md`: the design contract (colours, type, tiles, the line, every screen). The interface follows it.
- `content/a1/`: exercises as JSON. `content/exams/`: format and scoring of telc and Goethe. `content/notes.json`: the short notes on every station page.
- `src/content/schema.ts`: the rules every exercise must follow. `npm run content:check` applies them and also checks answers, word order and vocabulary level.
- `src/core/`: scoring, German checks, tiles (what counts as tried and as right) and spaced repetition. Plain functions with tests.
- `content/civics/answers.json`: answers, topics and explanations for "Leben in Deutschland". The questions are separate, see below.
- `src/features/`: one folder per screen or trainer.
- `src/i18n/`: interface texts. A new language needs one JSON file and an entry in `index.ts`, plus its translations in the content files.

## Rules for content

- All exercises are original. They copy the format of the exam, never its texts.
- The official "Leben in Deutschland" questions are not in this repository. They stay in `content/lid/`, which git ignores, until their reuse is cleared.

## Recordings

The listening exercises are in `content/a1/listening.json`, their recordings in `content/a1/audio/`. The recordings are in git, so you only need this section to change or add some.

1. Edit `content/a1/listening.json`.
2. Run `npm run audio`. It makes only new and changed recordings.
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
