---
name: Deutsch A1
description: A calm exam trainer for German A1 and "Leben in Deutschland", drawn as a Berlin U-Bahn line that you tile one exercise at a time.
colors:
  paper: "#F4EDE0"
  paper-raised: "#FBF7EE"
  ink: "#1B1A17"
  ink-hover: "#3A372F"
  muted: "#5E584D"
  track: "#E3D8C3"
  stone: "#7A705E"
  hoeren: "#2B58A8"
  lesen: "#C7331F"
  schreiben: "#F0B323"
  civics: "#C4581A"
  good: "#1E6F45"
  good-soft: "#DCEBD6"
  bad: "#A3261B"
  bad-soft: "#F6DDD6"
  paper-dark: "#1A1815"
  paper-raised-dark: "#24211C"
  ink-dark: "#F1E9DA"
  ink-hover-dark: "#DDD4C3"
  muted-dark: "#B5AC9B"
  track-dark: "#3A342B"
  stone-dark: "#756F62"
  hoeren-dark: "#7EA6F0"
  lesen-dark: "#F0705F"
  schreiben-dark: "#F2BE3A"
  civics-dark: "#F09A4A"
  good-dark: "#7FD19B"
  good-soft-dark: "#1F3A2A"
  bad-dark: "#FF9D94"
  bad-soft-dark: "#45201C"
typography:
  display:
    fontFamily: "'Jost Variable', Futura, 'Century Gothic', sans-serif"
    fontSize: "clamp(3.75rem, 14vw, 6rem)"
    fontWeight: 600
    lineHeight: 0.85
  headline:
    fontFamily: "'Jost Variable', Futura, 'Century Gothic', sans-serif"
    fontSize: "clamp(1.75rem, 5vw, 2.25rem)"
    fontWeight: 600
    lineHeight: 1.1
  title:
    fontFamily: "'Jost Variable', Futura, 'Century Gothic', sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "'Atkinson Hyperlegible Next Variable', 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  german:
    fontFamily: "'Atkinson Hyperlegible Next Variable', 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.4
  label:
    fontFamily: "'Atkinson Hyperlegible Next Variable', 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.35
rounded:
  none: "0"
  dot: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
  3xl: "64px"
  4xl: "96px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.ink-hover}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "48px"
  input:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "48px"
  tile-row:
    backgroundColor: "{colors.track}"
    rounded: "{rounded.none}"
    width: "8px"
    height: "14px"
  tile-wall:
    backgroundColor: "{colors.track}"
    rounded: "{rounded.none}"
    height: "28px"
  feedback-right:
    backgroundColor: "{colors.good-soft}"
    textColor: "{colors.ink}"
  feedback-wrong:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
---

# Design System: Deutsch A1

## Overview

**Creative North Star: "The Tiled Line"**

The exam is a Berlin U-Bahn line. Every exam part is a station, and every exercise is one tile on that station's wall. You do not read how far you are, you see it: tiles fill, stretches of line turn into colour, stations get a solid dot. The question the home page answers is "How much have I chipped away?", and the answer is a picture.

The page is warm cream paper with near-black ink, three bold colours and a lot of empty space. The Bauhaus influence is light: flat fills, squares and circles, a geometric face for numbers. Berlin shows in one strong detail, the line, and in a few small textures at the edges. Nothing decorates the German. The learner is still learning to read it, so every German word is crisp, large enough and spelled exactly as it is written.

It stays a calm tool. One primary action per screen. No time-based planning of any kind: no streaks, dates, goals, countdowns or "missed" anything. Progress only ever grows.

**Status:** agreed with the owner on 2026-12-18, before implementation. Where code and this file disagree, this file is right until it is changed on purpose. The two fonts are not installed yet (see Typography).

**Key Characteristics:**
- Progress is shown as tiles and a line, never as "8 of 20" text alone.
- Cream paper, ink, and one colour per skill. Flat: no gradients, no shadows.
- Square corners everywhere. Circles only where something is a station or a shape accent.
- German is always in the reading face, in its real capital and small letters.
- Left-aligned, asymmetric, spacious. No centred heroes, no grids of identical cards.

## Colors

Cream paper, near-black ink, and the Bauhaus triad doing a job: each colour is one skill's line.

CSS variables carry the token names (`--paper`, `--ink`, `--hoeren` …). Dark values are the `-dark` tokens and follow the system setting. `--sprechen` is `--ink`.

### Primary
- **Ink** (`ink`): text, rules, the primary button, the "you are here" marker, and the Sprechen line. In dark mode ink is cream and paper is warm black.
- **Cream Paper** (`paper`): the page. Never pure white.

### Secondary: one colour per skill
- **Signal Blue** (`hoeren`): Hören.
- **Vermilion** (`lesen`): Lesen.
- **Signal Yellow** (`schreiben`): Schreiben.
- **Ink** (`ink`): Sprechen.
- **Burnt Orange** (`civics`): the Leben in Deutschland tab, which shows no other skill colour.

A skill colour appears only on things that belong to that skill: its stretch of line, its tiles, its square marker, its station dot when complete, and one shape accent on its station page.

### Tertiary: answers and errors
- **Right Green** (`good`, `good-soft`): a right answer. Green is not a skill colour.
- **Ink** (`ink`): a wrong answer. A wrong answer is not an error, so it is not red, and red stays free to mean Lesen.
- **Error Red** (`bad`, `bad-soft`): only for things that failed, such as an import or an invalid field. Never on tiles or lines.

### Neutral
- **Muted** (`muted`): secondary text. 6:1 on paper.
- **Track** (`track`): the untravelled line and the open tile.
- **Stone** (`stone`): input borders, the foot of an open tile, and the trainer line (Vocabulary, Word order).
- **Raised Paper** (`paper-raised`): input fields only.

### Named Rules
**The Yellow Keyline Rule.** Yellow is too light to stand alone on cream (1.6:1). In light mode every yellow fill carries a 1px ink line along its own outline: a rectangle around a whole tile, a triangle around a half tile, both edges of the line. Dark mode needs no keyline.

**The Marks Not Sentences Rule.** Skill colours carry marks, not text. The only things allowed on a skill colour are an icon or one large number. On blue, vermilion, orange and ink it is paper-coloured; on yellow it is ink.

**The Never Colour Alone Rule.** Every state is also a shape or a word: tiles are empty, half or whole; feedback has an icon and text.

Measured on paper: ink 15:1, muted 6:1, blue 5.9:1, vermilion 4.6:1, orange 3.8:1, stone 4.2:1, green 5.3:1. Dark values pass the same checks, and the skill colours stay apart for red-green and blue-yellow colour blindness.

## Typography

**Display Font:** Jost Variable (with Futura, Century Gothic)
**Body Font:** Atkinson Hyperlegible Next Variable (with Helvetica Neue, Arial)

**Character:** a geometric face for the few big things, and a face built for telling letters apart for everything that is read. Atkinson Hyperlegible keeps I, l and 1 distinct, which matters to someone learning the spelling.

Both are open fonts (OFL) and are self-hosted from `@fontsource-variable/jost` and `@fontsource-variable/atkinson-hyperlegible-next`. **They are not installed yet and need the owner's OK.** Until then the fallbacks apply.

### Hierarchy
- **Display** (600, clamp 3.75rem to 6rem, 0.85): the one big number on a home page.
- **Headline** (600, clamp 1.75rem to 2.25rem, 1.1): page and station titles in English.
- **Title** (600, 1.25rem, 1.2): section heads such as "Notes" and "To repeat", and the numbers of notes.
- **Body** (400, 1rem, 1.5): everything read. Strong is 600. Lines stay under 70 characters.
- **German** (600, 1.125rem, 1.4): German example sentences. Always marked `lang="de"`.
- **Label** (400, 0.875rem, 1.35, muted): supporting lines. Nothing is smaller than 0.8125rem.

### Named Rules
**The Exact Spelling Rule.** German appears exactly as it is written: nouns with a capital letter, everything else small, ß stays ß. No `text-transform`, no small caps, no all-lowercase or all-capitals styling, anywhere, including headings, station names, badges and buttons. Code that changes the case of shown German needs a content check behind it.

**The Reading Face Rule.** German is always set in the body face, at any size. The display face is for numerals and English headings only. A heading that contains German words (Hören, Leben in Deutschland, "können, möchten, müssen") uses the body face at the same size and weight 600.

**The No Script Rule.** No handwriting, brush, stencil or decorative fonts, including inside texture accents.

## Layout

One column, left-aligned, generous. Space separates things; boxes do not.

- **Spacing:** multiples of 4px. Inside a component 8 to 16px, between components 24 to 32px, between page sections 48 to 64px.
- **Widths:** reading pages (station, exercise, round end, guide, settings) 40rem. Home pages 68rem.
- **Side padding:** 20px on a phone, 32px from 768px, 48px from 1100px.
- **Breakpoints:** phone below 768px, tablet from 768px, desktop from 1100px. Everything works at 320px.
- **Touch targets:** at least 44px. Station rows are at least 56px high.

### Header
App name on the left, two text tabs (A1 exam, Leben in Deutschland), and Exam guide and Settings on the right as icon with label (icon only, with an accessible name, on a phone). The header is paper, 56px high, with no fill and no rule. On a phone the tabs move to a second row.

### Home, A1 exam: phone and tablet
In this order, and nothing else:

1. **The number.** Whole tiles so far in the display face, with "tiles laid" beside it and the total in muted text below ("437 on the whole line").
2. **The skill band.** Four equal bars, one per skill, because each skill is 15 of the 60 points. Each fills with that skill's share of whole tiles. The skill name sits under its bar.
3. **The estimate.** One muted sentence: "Estimate today: 23 to 35.5 of 60 points. You pass with 36." With too few answers it says so. It never promises a pass.
4. **The here card.** "You are here", the station name, the open round as small squares, and the page's one primary button, "Continue". Below it, one muted line with the last two other stations ("Before that: …") and any other open rounds as links. On a first visit it reads "Start here" with the first station and "Start".
5. **The line.** It runs down the page in exam order: Hören (3 stations), Lesen (3), Schreiben (2), Sprechen (3), then the end station "Exam". Each skill starts with its square marker and German name. Each station row has the dot on the line, the English name, and a row of tiles. The whole row opens the station page.
6. **The trainer line.** A shorter stone line with two stations: Vocabulary and Word order.

The here card never mentions time: no "last practised", no days away.

### Home, A1 exam: desktop
- Top row: the number and the estimate on the left, the here card on the right (at most 26rem wide).
- The line runs across the full width with four equal stretches and the Exam station at the right end. The skill band is left out, because the line itself is in view.
- Under each stretch, a column: the skill name, then its stations with name and tile row.
- The trainer line sits below as two columns.

### Home, Leben in Deutschland
The same page in orange: the number (questions answered right), the estimate against the pass mark, the here card, and one line with the nine topics as stations and "Test simulation" as the end station. No skill band. This line runs down the page at every width: its end station holds the test button and the last results, which need room to the right, so on desktop the line stands on the left and the facts about the real test on the right.

### Station page
Back link ("The line"), the German name of the part in the body face ("Hören Teil 2"), the English title, one line with its weight ("4 of the 60 exam points"), the wall of tiles with its legend, the primary button (Start a round, or Continue the round), then the notes. The button comes before the notes, so a round is always in reach without scrolling. Vocabulary and Word order list their topics and rules here, each with its own row of tiles. Forms and messages are listed one by one below the notes, each with its own tile, so a single one can be opened again.

### Round end
Title ("Round done" or "Station complete"), the wall with the new tiles filling in, the legend with counts, the actions, then "To repeat" with each mistake and the reason.

## Elevation & Depth

Flat. There are no shadows, no blur and no gradients anywhere. Depth comes from two things only: 1.5px ink rules that close off a block, and flat shapes that overlap the edge of the page.

**The Flat Paper Rule.** If something needs to stand out, give it space, an ink rule or the ink fill. Never a shadow or a tinted card.

## Shapes

Squares and circles.

- **Corners:** 0 radius on buttons, inputs, tiles, options, feedback bands and focus outlines.
- **Circles:** station dots, the here marker, the audio play button, and shape accents. Nothing else is round.
- **Rules:** 1.5px ink above and below the here card and above a section head. 3px in the skill colour on the left of a German example.
- **Shape accents:** one flat Bauhaus shape per screen at most (quarter circle, circle or bar) in the skill colour, cut by the edge of the page. Decorative, hidden from screen readers, never under text.
- **Berlin textures:** small accents only, at most 160px, monochrome, cut to one of the shapes above. Allowed on the "Station complete" moment, empty states, the Exam station page and the not-found page. Never on the home line, in notes, or anywhere inside an exercise. The Fernsehturm is a flat drawn silhouette at the Exam station and nowhere else. Every new texture image is shown to the owner before it ships.

## Components

### Tiles (signature)
One tile is one exercise.

- **Open:** track fill with a 1px stone foot along the bottom.
- **Half:** tried, not right yet. The skill colour fills the top-left triangle.
- **Whole:** answered right at least once. Solid skill colour.
- A tile never goes back. Half becomes whole; whole stays whole.
- **What counts as whole:** for checked exercises, everything right in one attempt. For self-rated ones (message, speaking), at least 60% of the points once. A vocabulary card is whole when it was rated good once. All of this is read from the existing attempt log, so earlier practice shows up as tiles.
- **Row tile:** 14px high, 5 to 8px wide, 2px gap, one row. Used on home pages.
- **Wall tile:** 28px high, 4px gap, 5 columns on a phone and 10 from 768px. Used on station pages and at the end of a round.
- **Group tile:** a home row shows at most 30 tiles. A station with more exercises shows one tile per group there, and the group is the smallest of 2, 5, 10, 20 or 50 exercises that fits the row (whole when the whole group is whole, half when any of it is started). Every tile stands alone on the station page.
- **Motion:** a tile fills with a diagonal wipe from its top-left corner (280ms, `cubic-bezier(0.23, 1, 0.32, 1)`). At the end of a round the new tiles fill one after another, 60ms apart, at most eight animated. Nothing loops.
- **For screen readers:** a row or wall is one image with a text alternative ("11 right, 1 tried, 8 open"). The legend on the station page shows the same counts as text.

### Line and stations (signature)
- **Line:** 8px thick, track colour. From each station, the stretch to the next fills with that station's share of whole tiles, in the skill colour (300ms).
- **Station dot:** 16px circle, paper fill, 2.5px ink ring.
- **Complete station:** 20px circle in the skill colour with a check.
- **Here marker:** 22px ink ring with a 6px ink centre. No colour, so it never clashes with a line.
- **End station:** 24px double ink ring.
- **Skill marker:** 10px square in the skill colour before the skill name.
- Vertical below 1100px, horizontal from 1100px. The Leben in Deutschland line is vertical at every width (see its home page).
- "round open" stands as one small muted line under the station name.

### Skill band
Four bars, 12px high, 4px apart, track fill with the skill colour growing from the left. Phone and tablet only.

### Here card
No box and no fill: ink rules above and below, 16px padding. Label, station name (body face, 600, 1.25rem), open round as 10px squares in the skill colour, primary button on the right. Below it, as plain links: the stations visited before ("Before that:") and other open rounds ("Also open:"). A station appears in only one of the two.

### Buttons
- **Shape:** square, 48px high, 20px side padding, body face 600.
- **Primary:** ink fill, paper text. One per screen.
- **Secondary:** paper fill, 1.5px ink border.
- **Text link:** underlined, ink.
- **Hover:** the fill lightens to `ink-hover`. **Press:** scale 0.97 for 120ms. **Focus:** 3px ink outline, 2px away.
- No disabled-looking buttons where a hint can explain what is missing.

### Navigation
Text tabs in the body face. The current tab has a 3px ink underline; the others are muted. No pills, no fills.

### Notes
Three to five per station, written like the working notes of a language teacher. Each has its number in the display face, one bold sentence that states the point, at most two plain sentences, and where it helps one or two German examples with a 3px rule on the left, the German in the German style and the English below in muted text. Strictly A1, original, never from exam material.

### Exercise screen
The existing structure stays: one task, a keyboard key for every choice, feedback at the bottom.

- **Header:** close, station name with its skill marker, and the round as small squares that use the tile states. No colour band.
- **Options:** full-width rows, at least 56px, 1.5px stone border, the key (1, 2, 3) in a 24px square. Selected: 2px ink border and an ink key square.
- **Right:** soft green band, check icon, "Right".
- **Wrong:** ink band, cross icon, "Not right", and the right answer with the reason.
- **Audio:** a 56px ink circle to play. The plays that are left are shown as squares.

### Inputs
Raised paper fill, 1.5px stone border, square, 48px high. Focus: 2px ink border. A field that could not be read or saved: 2px error-red border and a message with an icon. A wrong answer in a form is not an error: 2px ink border and a cross with the reason, as everywhere else; a right one gets a 2px green border and a check. The ä ö ü ß keys are 44px square secondary buttons.

### Round end
- **Title:** "Round done", or "Station complete" when the last tile turned whole. The complete station dot scales from 0.9 to 1 once (200ms).
- **Wall:** the whole station, or the topic or rule of the round. A station with more than 60 tiles shows the tiles of this round instead.
- **Actions:** exactly one is primary. "Practise the mistakes" while the round had mistakes; otherwise "Next station: …" once the station is complete; otherwise "Another round". The others, and "The line", are links.

### Motion in general
Only state changes move. No page transitions, nothing on keyboard shortcuts, nothing that repeats. With reduced motion set, every change is instant.

## Do's and Don'ts

### Do:
- **Do** show progress as tiles, a filling line and station dots. Keep exact counts as small text and for screen readers.
- **Do** keep one primary button per screen, in ink.
- **Do** keep German in the body face, with `lang="de"`, in its exact spelling.
- **Do** give every state a shape or a word as well as a colour.
- **Do** left-align and leave space. A screen with less on it is the better screen.
- **Do** check new colour pairs: 4.5:1 for text, 3:1 for marks, or a keyline.
- **Do** respect reduced motion and keep everything usable by keyboard at 320px.

### Don't:
- **Don't** use "N of M" text as the main way to show progress.
- **Don't** show streaks, dates, goals, countdowns, reminders, overdue counts, time away or a backlog.
- **Don't** use gradients of any kind, purple or blue least of all, or shadows, blur or glow.
- **Don't** build a centred hero, or a grid of identical rounded cards.
- **Don't** round corners. Circles are for stations and shape accents.
- **Don't** use handwriting or decorative fonts, or change the case of German with styling.
- **Don't** put texture, shapes or the display face inside exercise content or notes.
- **Don't** put running text on a skill colour, or yellow on cream without its keyline.
- **Don't** use red for a wrong answer, or a skill colour for anything that is not that skill.
- **Don't** design placeholder states for parts that are not built. A part appears when it exists.
- **Don't** promise a pass, in any wording.
