# Deutsch A1

Practice app for the German A1 exam (telc Deutsch A1 / Start Deutsch 1) in English and Turkish. Everything is stored in the browser. There is no account and no server.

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
| `npm run build` | Content check, type check and production build in `dist/` |

## Where things are

- `content/a1/`: exercises as JSON. `content/exams/`: format and scoring of telc and Goethe.
- `src/content/schema.ts`: the rules every exercise must follow. `npm run content:check` applies them and also checks answers, word order and vocabulary level.
- `src/core/`: scoring, German checks, suggestion and spaced repetition. Plain functions with tests.
- `src/features/`: one folder per screen or trainer.
- `src/i18n/`: interface texts. A new language needs one JSON file and an entry in `index.ts`, plus its translations in the content files.

## Rules for content

- All exercises are original. They copy the format of the exam, never its texts.
- The official "Leben in Deutschland" questions are not in this repository. They stay in `content/lid/`, which git ignores, until their reuse is cleared.

## Design skills

The Claude Code skills used for the interface are not in git. To install them:

```bash
npx skills add emilkowalski/skills
npx skills add Leonxlnx/taste-skill
```
