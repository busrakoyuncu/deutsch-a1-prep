---
name: Deutsch A1
description: A calm exam trainer for German A1 and "Leben in Deutschland". A near-white page, and every group of things on its own flat, rounded field.
colors:
  paper: "#FBFAF7"
  surface: "#F1F0EA"
  paper-raised: "#FFFFFF"
  ink: "#141417"
  ink-hover: "#2E2E33"
  muted: "#5D5D58"
  track: "#E2E1DA"
  line: "#DDDCD4"
  stone: "#85847D"
  hoeren: "#2F5BEA"
  hoeren-tint: "#E3E9FF"
  lesen: "#DD4426"
  lesen-tint: "#FFE5DC"
  schreiben: "#A87200"
  schreiben-tint: "#FFEEB8"
  sprechen: "#0B7F61"
  sprechen-tint: "#D9F2E7"
  civics: "#C85510"
  civics-tint: "#FFE7D2"
  topics: "#A03080"
  topics-tint: "#FAE3F3"
  good: "#17794A"
  good-soft: "#DCF2E3"
  bad: "#B3261E"
  bad-soft: "#FDE3DF"
  paper-dark: "#0F0F11"
  surface-dark: "#1A1A1D"
  paper-raised-dark: "#242428"
  ink-dark: "#F3F2EE"
  ink-hover-dark: "#DAD9D3"
  muted-dark: "#A9A8A1"
  track-dark: "#2F2F34"
  line-dark: "#2C2C31"
  stone-dark: "#807F78"
  hoeren-dark: "#8FABFF"
  hoeren-tint-dark: "#172142"
  lesen-dark: "#FF8D73"
  lesen-tint-dark: "#3A1B13"
  schreiben-dark: "#F0BF3A"
  schreiben-tint-dark: "#33290B"
  sprechen-dark: "#58D3AC"
  sprechen-tint-dark: "#0F2C24"
  civics-dark: "#FF9C5A"
  civics-tint-dark: "#39200F"
  topics-dark: "#F094D2"
  topics-tint-dark: "#371530"
  good-dark: "#72D49C"
  good-soft-dark: "#173524"
  bad-dark: "#FF9D94"
  bad-soft-dark: "#45201C"
typography:
  display:
    fontFamily: "'Bricolage Grotesque Variable', 'Hanken Grotesk Variable', 'Helvetica Neue', sans-serif"
    fontSize: "clamp(5rem, 21vw, 7.5rem)"
    fontWeight: 700
    lineHeight: 0.78
    letterSpacing: "-0.055em"
  headline:
    fontFamily: "'Bricolage Grotesque Variable', 'Hanken Grotesk Variable', 'Helvetica Neue', sans-serif"
    fontSize: "clamp(2rem, 7vw, 2.75rem)"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  title:
    fontFamily: "'Hanken Grotesk Variable', 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 650
    lineHeight: 1.25
  body:
    fontFamily: "'Hanken Grotesk Variable', 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  german:
    fontFamily: "'Hanken Grotesk Variable', 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.4
  label:
    fontFamily: "'Hanken Grotesk Variable', 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.25rem
rounded:
  card: "1.75rem"
  row: "1rem"
  field: "0.875rem"
  key: "0.5rem"
  pill: "9999px"
spacing:
  unit: "4px"
  gap: "16px"
  gap-wide: "20px"
  card: "20px"
  card-wide: "28px"
components:
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "{spacing.card}"
  card-tint:
    backgroundColor: "{colors.hoeren-tint}"
    rounded: "{rounded.card}"
  here-card:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.card}"
  row:
    backgroundColor: "rgb(255 255 255 / 0.72)"
    rounded: "{rounded.row}"
    height: "56px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    height: "48px"
  chip:
    backgroundColor: "color-mix(in oklab, {colors.ink} 8%, transparent)"
    rounded: "{rounded.pill}"
    height: "40px"
  bar:
    backgroundColor: "{colors.track}"
    rounded: "{rounded.pill}"
    height: "12px"
---

# Design contract: Fields

**Creative North Star: "Fields"**

A near-white page. Every group of things lies on its own flat, rounded field, and the space between fields is what separates them. Colour is used as area: each skill has a soft tint for the field it lives on and a strong tone for what fills. One field per page is in ink, and it holds the one main button.

**Status:** third direction, built on 2026-12-18 after the owner rejected the first two. What was rejected and why, in the owner's words: the rows of small progress tiles ("squares all over the web site … incredibly ugly"), then the U-Bahn line ("the train stops analogy failed, too disturbing"), the look as a whole ("does not feel modern or minimalistic") and the structure ("too many headers - texts without clear separation"). Where code and this file disagree, this file is right until it is changed on purpose.

**What follows from that feedback**
- No metaphor. No line, stations, dots on a track, tiles or maps. Parts of the exam are rows on a field.
- Separation comes from fields and space. No rules between things, no frames around groups.
- One loud thing per field. A field has at most one small, quiet label; the content is the loud part.
- Progress is always one solid, rounded bar that fills. Never rows or grids of small boxes, never "8 of 20" as the main display.
- No schedule pressure anywhere: no streaks, dates, goals, countdowns, or "last practised".
- German is always shown in its exact spelling and case, with `lang="de"`.
- One word for a piece of the exam: "part". The interface, this file and the addresses (`/part/H2`) use it. The words of the rejected designs ("station", "line", "tile", "You are here") never appear in the text, and not in the code either: there it is `part`, `round`, and the states `open`, `tried` and `right`.

## Colors

### Neutral
- **Paper** (`paper`): the page.
- **Surface** (`surface`): a neutral field.
- **Raised** (`paper-raised`): inputs, answer options, sheets of German text.
- **Inset**: a row or patch on a field. White at 72% in light mode, white at 6% in dark mode, so it is always a lighter patch of whatever lies below.
- **Ink** (`ink`): text, the primary button, the "left off" field.
- **Muted** (`muted`): secondary text. At least 4.5:1 on paper, surface and every tint.
- **Track** (`track`): the empty part of a bar on a neutral field. On a tinted field the track is 20% of the skill colour.
- **Line** (`line`): the hairline around a sheet of German text and between form rows. Nowhere else.
- **Stone** (`stone`): input borders, and the bars of Vocabulary and Grammar.

### One colour per skill
Each has a strong tone (bars, marks, the dot before a name) and a soft tint (its field).

- **Blue** (`hoeren`): Hören.
- **Vermilion** (`lesen`): Lesen.
- **Ochre on yellow** (`schreiben`): Schreiben. The tint is yellow, the strong tone is a dark ochre, so it holds on the tint without an outline.
- **Green** (`sprechen`): Sprechen.
- **Orange** (`civics`): the Leben in Deutschland tab, which shows no other skill colour.
- **Plum** (`topics`): the Learn A1 tab, which shows no other skill colour.

In dark mode the tints become deep tones of the same hue and the strong tones become light.

### Answers and errors
- **Right** (`good`, `good-soft`): a right answer.
- **Ink**: a wrong answer. A wrong answer is not an error, so it is never red.
- **Error red** (`bad`, `bad-soft`): only for things that failed, such as an import.

### Rules
- **Colour is area.** A skill colour appears as the tint of a field, the fill of a bar, a mark, or the 10px dot before a name. Never as text colour.
- **Never colour alone.** Every state is also a shape or a word: a mark is a ring, pale, or solid with a check; a bar comes with its counts in words; feedback has an icon and text.
- **Inside ink, everything swaps.** In the "left off" field and the bottom bar after a wrong answer, paper and ink change places and the skill colours take their light tones.

## Typography

Two families, both installed from npm (open licence, bundled with the app, no request to another server).

- **Bricolage Grotesque** (display): the big number, page titles, the title of the "left off" field, and the German names of the four skills. Weight 700, tight tracking (-0.035em to -0.045em, -0.055em on the big number).
- **Hanken Grotesk** (everything else): body, German text, buttons, labels. It has a plain zero, which matters in an app full of points.

### Hierarchy
- **Big number:** display, clamp(5rem, 21vw, 7.5rem). One per home page. Its label ("answered right") stands beside it and moves under it where the field is too narrow.
- **Page title (h1):** display, clamp(2rem, 7vw, 2.75rem).
- **Skill name:** display, 3.25rem (clamp(2.75rem, 14.5vw, 3.5rem) on a phone), line height 0.9, in the strong colour of the skill. All four have the same size; "Schreiben" sets it.
- **Title of the "left off" field:** display, clamp(1.875rem, 14.5% of the field's inner width, 3.25rem), so the longest single word of a title ("Announcements") stays on one line.
- **Row name, button:** body, 600.
- **German sentence:** body, 1.125rem, 600.
- **Second line, chip, small control:** 0.9375rem (`text-aside`).
- **Label of a field:** 0.8125rem, 600, muted. Never capitals.
- **Body:** 1rem (17px), 1.5.

### Rules
- **One title per page.** Everything else that names a group is a small label.
- **Text is ink or muted.** The one exception is the four skill names on the A1 home page: display size only, where the strong colour passes 3 to 1 on its tint (3.6 to 1 at the lowest, Lesen and Schreiben).
- **No capitals for emphasis, no letter-spaced small caps.** German keeps its exact case everywhere.

## Layout

- **Spacing:** multiples of 4px. 16px between fields (20px from 896px). Inside a field 20px (28px from 768px). 6px between rows.
- **Widths:** home pages 70rem, pages that are read 42rem.
- **Side padding:** 16px on a phone, 32px from 768px, 48px from 1100px.
- **Breakpoints:** phone below 768px, wide from 896px (home pages lay fields side by side), desktop from 1100px, two columns on both home pages from 1280px. Everything works at 320px.
- **Sizes are in rem,** and the root is 17px, so everything grows with the text. Where this file says 48px it means 3rem (51px on screen); 56px is 3.5rem, 40px is 2.5rem, a 12px bar is 0.75rem and a 6px bar 0.375rem.
- **Touch targets:** rows 56px, buttons 48px, chips 40px.

### Header
The name of the app in the display face, which leads to Learn A1, the page the app opens on. Then the three tabs as one switch (a grey pill track, the current tab a white pill), and Exam guide and Settings on the right (icon only, with an accessible name, on a phone). On a phone the switch is a second row.

### Home, A1 exam
The four German skill names are the face of this page: large, each in its own colour, each with its parts beside it. Everything else is quieter than they are.

Two columns from 1280px:

- **Left column** (26rem wide; it stays in view while the right one scrolls, and if it is taller than the window it stops with its end in view):
  1. **Left off**: the ink field. Small label ("Where you left off", or "Start here" before the first answer), the name of the part in the display face as large as the field allows, its German name with a dot ("Hören Teil 2"), one bar across the field (the open round, or else the part), and the page's one primary button. Below it, as chips: the level check while there is no estimate, the parts practised before ("Go back to:"), other open rounds and open mock exams. It never mentions time.
  2. **Overall**: the big number with "answered right", "of N exercises" (all practice exercises, without the mock exams), one ink bar for everything, the estimate as one muted sentence, and a chip to the exam guide. It never promises a pass.
- **Right column:**
  3. **Four skill fields**, one under the other, each in its tint. On the left the German name in the display face and in the strong colour of the skill, the English name under it, and at the bottom one 12px bar for the skill. On the right its exam parts as rows.
  4. **Mock exam** (neutral): label and one sentence on the left, one row per mock exam on the right. A row shows "begun" while the exam is open, or else its latest result ("41.5 of 60 points") with a short bar. It opens the page of that exam.
  5. **Trainers** (neutral), built the same way: label and one sentence on the left, Vocabulary and Grammar as rows on the right.

Below 1280px there is one column. From 896px Left off (7 of 12 columns) and Overall (5) share the first row. Below 768px the name and bar of a skill sit above its rows.

There is no separate field for the exam guide: the chip on the Overall field and the link in the header lead to it.

### Home, Leben in Deutschland
The same two columns as the A1 home page, in orange.

- **Left column** (26rem wide, stays in view): **Left off** (the topic or round, its bar, the primary button, then as chips the topics practised before and the other rounds: mixed, my mistakes) and **Overall** (the big number with "answered right", "of 310 questions", one bar, the estimate against the pass mark).
- **Right column:** the nine topics as rows on one tinted field, and under it neutral fields: the test simulation and the facts about the real test side by side. Once a test is finished, a third field with the last results stands beside the test simulation, and the facts go under both. An open test shows a short bar and "5 of 33 answered".

Below 1280px there is one column. From 896px Left off (7 of 12 columns) and Overall (5) share the first row, and the neutral fields stand one above the other beside the topics (7 and 5). Below 896px everything is one column in reading order: Here, Overall, topics, test simulation, last tests, real test.

Both home pages have no title on screen: the tab in the header says where you are. For a screen reader the page still starts with its name as a hidden title, and the big number is plain text, not a heading.

### Part page
A chip back to the overview. Then one tinted field: the German name of the part with its dot, the title, one sentence on what it is and its weight, the bar with its legend, and the primary button. Below it, neutral fields in this order: topics or rules (Vocabulary, Grammar), what goes wrong often, the notes, all forms or messages, then the study fields of the part.

### Topic and rule page
A row of a topic (Vocabulary) or a rule (Grammar) opens its own page: a chip back to the part, one tinted field with the German name and its dot, the title, one sentence on what the topic or rule covers, the bar with its legend once something was tried, and the primary button for a round of only that. Below it, the study fields.

### Round end
One tinted field. A quiet line names the part (or topic, or test) with its dot. The headline is the result in numbers: "3 of 5 points", "20 of 33 right". Under it, only when it applies, one muted sentence: "Everything was right.", "This part is complete.", or the verdict of a civics test. Then the bar, growing by what the round added, and its legend, which starts with what it counts ("This part so far"), because the headline counts the round and the bar counts the whole part. Then the ways on: one primary button and at most two chips. While there are mistakes to repeat, the next part is not offered. Enter takes the primary button. Below the field a neutral field "To repeat", one row per mistake with the reason.

### Mock exam
A whole exam in three sections: Hören, Lesen und Schreiben (one clock for both), Sprechen. It can be left at any point and between sections.

- **Page of a mock exam:** a chip back to the overview, then one neutral field: the title ("Mock exam 1"), one sentence, the three sections as inset rows (German name with its dot, points and minutes; a check and "handed in" once a section is done, an ink tag "next" on the one that comes now), and the page's primary button: "Start the exam", "Continue the exam", or "See the result" with a chip "Sit it again". Below it neutral fields: the results so far (the latest first, each with its points, the four skills and a bar with the pass mark; never a date), and "Good to know" with four plain sentences on how this differs from the real exam.
- **A section** uses the exercise screen with three changes. Nothing is checked or explained: the main button is "Next", and "Back" stands beside it. The header always counts ("3 / 15") and shows the time left as quiet text ("38 min left"). Help that only practice has is gone: the phrases and the English lines of a message, the meaning under a speaking card, "Say it again".
- **The clock** is the one clock in the app. It only tells: when the time is over it says "Time is over" in ink and nothing else changes. Sprechen has no clock, because the exam's 15 minutes are for a group.
- **Handing in:** the last page of a written section names the exercises without an answer as chips and has its own button "Hand in". Enter does nothing there. After Lesen und Schreiben the message gets its points on the usual message check, without "Change my text".
- **Sprechen:** the introduction is one screen with the exam's card (seven German words on a white sheet) and the two things the examiner asks afterwards, then a screen to give the points, next to the sentences written on the page of that part. The cards of parts 2 and 3 are rated as in practice.
- **Result:** the round end on a neutral field. The headline is the total ("41.5 of 60 points"), under it one muted sentence with the pass mark and that the message and speaking are the learner's own rating, then one bar with a small mark at the pass mark. A line names the part that lost the most points, and the primary button practises it. Below it neutral fields: "By skill" (each German skill name in its colour with its points and a 12px bar, and its parts as small lines), "Time" (minutes per section beside what the exam gives), and "To repeat". It never promises a pass.

### Settings
A column of neutral fields, one subject each, with the usual quiet label: the exam, moving progress, without internet, the microphone, the voices' credits. Nothing is folded away. "Without internet" says in one sentence what stays on the device, and has one secondary button ("Keep all recordings") with the size beside it as quiet text. While the recordings arrive, a bar fills; when all are there, the button is gone and one line with a check says so. Where it cannot work (the address is not secure), only one muted sentence stands there.

## Elevation & Depth

Flat. Fields are fills, not boxes: no borders around them and no shadows under them. The only shadow in the app is a 1px one under the current tab in the header switch. No gradients, no blur.

## Shapes

- **Fields:** 28px radius.
- **Rows, answer options:** 16px. **Inputs:** 14px. **Key hints:** 8px.
- **Buttons, chips, bars, the tab switch:** full pills.
- **Circles:** the dot before a skill name, marks, the close button, the play button.

## Components

### Field
`card`: surface fill, 28px radius. `card-tint` gives it the tint of its skill. At most one label, small and muted, as the field's heading.

### Left off field
Ink fill, paper text, 28px radius. Label, title in the display face, the German name of the part with its dot, an 8px bar across the field, primary button (paper on ink here), chips below.

### Row
One exam part, topic or rule on a field: an inset patch, 56px high, 16px radius. Name on the left (600), then "current" as a small ink pill if you left off there, then a short bar (48px, 80px where the row is wide enough for it, 32px on phones narrower than 360px, where the current row has no bar at all, so that no name is broken inside a word) or a solid mark with a check once everything is right, then a caret. The whole row is one link or button. Hover: the patch turns fully white. Press: scale 0.99.

### Progress: bars and marks
- **Every exercise has one of three states:** open, tried (not right yet), or right (answered right at least once). A state never goes back.
- **What counts as right:** for checked exercises, everything right in one attempt. For self-rated ones (message, speaking), at least 60% of the points once. A vocabulary card is right when it was rated good once.
- **Bar:** a pill track with two rounded fills from the left: the strong skill tone for the share answered right, a pale tone of it (38%) under it for everything tried. 12px on the overall field, on a skill field and on a part page, 6px in rows and under the exercise header. A bar that shows only one share (how far a round, a test or a recording is) is the same shape with one fill.
- **No empty bars.** A bar is drawn once something was tried. An untouched part, skill, topic or page shows no track at all: a row of empty tracks looks like a page that is still loading. The count is still there for a screen reader, and on a part page as the legend. The two rails that belong to something running (the round in the header, a recording) are the exception. A fill that stands for something is never shorter than 12px, so the first right answer among more than a thousand exercises still shows as a short pill.
- **Legend:** under a part's bar, the counts in words with a small mark each: "12 right · 3 tried · 5 open". At the end of a round it starts with what is counted: "This part so far".
- **Mark:** 16px circle for one form or message in a list. Open: a ring. Tried: pale fill with a ring in the skill tone. Right: solid with a check.
- **Motion:** a fill changes over 300ms (`cubic-bezier(0.23, 1, 0.32, 1)`). At the end of a round the bar starts where it stood before and grows to where it stands now (700ms, after 250ms). Nothing loops.
- **For screen readers:** a bar is one image with a text alternative ("11 right, 1 tried, 8 open"). In a row the bar is decoration and the same words follow the name as hidden text.

### Buttons
- **Primary:** ink pill, 48px high, 24px side padding, 600. One per screen.
- **Secondary:** the same pill in 8% ink.
- **Chip:** a 40px pill in 8% ink for small ways on (back, "Go back to", "Another round", "How the exam works").
- **Hover:** primary lightens, the others go to 15% ink. **Press:** scale 0.97 for 120ms. **Focus:** 3px ink outline, 2px away.

### Study fields
Study material as a language teacher would put it on the board, one neutral field per point, each with one quiet label. A field holds at most three short sentences of text and then one of:
- **Lines:** German on an inset patch, bold, with the English below in muted text. Short lines sit two to a row where there is room.
- **Table:** a small table whose rows are inset patches with rounded ends and no lines between cells. The first column is bold. On a phone the cells are narrower, words never break inside, and a table too wide for the screen scrolls inside its field, never the page. Three columns at most for anything but verb forms.
- **Common mistakes:** a patch per mistake: the wrong form muted and struck through after a cross, the right one bold after a check, then why in one sentence. Screen readers hear "Not right" and "Right", so nothing depends on the icons.
German words inside the muted English keep the ink colour, so the eye finds them. Strictly A1, original, never from exam material; `npm run content:check` holds every German line, table cell and right form to the word list and the word-order check.

### Learn A1
The home page has the same left column as the others, and beside it one tinted field for A1.1 and one for A1.2, each a list of rows: English title, German name below, the usual short bar, and the solid check once everything in the topic was right. No topic is locked.

A topic is one page in reading order. First the title, which gets a plum circle with a check once everything was right, and a chip that goes straight to the exercises. Then the explanation as study fields, where every German line has a listen button. Then one tinted field per kind of exercise, each with a label and one sentence that says what to do: match, missing word, word order, listen and write, write in German, mixed. Last a neutral field to say a sentence aloud, which does not count.
- **Checked at once:** a pair with the second tap, a word order with the last word, a missing word on Enter, on leaving the field or after a short pause. A pause only ever says "right", so nobody is corrected in the middle of a word. A sentence is checked on Enter or "Check".
- **Wrong:** a cross, where to look ("Look at the letters in heißt"), the rule in one line, and a chip "Show the answer". The shown answer goes as soon as typing starts, and the exercise stays open until it is right.
- **Right:** the row becomes the whole German sentence with a check, its meaning, the rule and a listen button. Other capitals, or ae, oe, ue and ss, count as right with one line that says so.
- **Extra letters:** ä ö ü ß stay in view at the top of a field while its exercises scroll.
- **Practise again** opens every exercise once more. The check stays.
- **A word:** every German word in an example can be tapped. It has no underline, one sentence at the top of the page says so. Its meaning stands in a black floating field at the lower edge, like the bottom bar of an exercise, with a listen button, a bookmark to save it, and a cross. It stays until the next word, the cross, Escape, or another page. The words are no buttons, so that a screen reader reads whole sentences; the search on the home page gives the same words to the keyboard.
- **Conversation:** lines on inset patches, the second person moved to the right. Whoever takes a part sees only what was said so far, and their own next line in English.
- **Search:** one field above the two lists. While it holds something, the results stand in the place of the lists.
- **Review and My words** are two rows in the left column. The review row is there as soon as there is something to repeat. It never says how much, or that anything is due.

### Notes
Three to five per part on one neutral field, written like the working notes of a language teacher. Each has its number in a small ink circle, one bold sentence, at most two plain sentences, and where it helps one or two German examples, each on its own inset patch with the English below in muted text. Strictly A1, original, never from exam material.

### Exercise screen
- **Header:** a round close button, the name of the part with its dot, and one 6px bar across the width that fills as the round goes on. A long round and every test also shows "3 / 33".
- **Options:** white rows, 16px radius, a quiet edge, the key (1, 2, 3) in a small grey square. Selected: 2px ink edge.
- **Bottom bar:** a field of its own, as wide as the content, 28px radius. It floats above the lower edge (20px, on a phone 8px from the edge and the sides) and never runs to the edge of the screen. It holds the one action on the right, and the ä ö ü ß keys where text is typed. Neutral before checking. After checking it takes the colour of the verdict and says it on the left: soft green with a check for right, ink with a cross for not right.
- **Explanation:** a neutral patch under the options.
- **Focus:** a new exercise takes the keyboard focus, so a screen reader reads it and Tab starts in it. After "Check" the focus is on the main button, and the result of a round takes it at the end. A held key presses a button once.
- **Civics test:** one question at a time, no clock and no overview of numbered boxes. Under each question a quiet "Go to the end". The last page names the questions that are still open as chips ("Question 12"), up to eight of them. With more open it says how many and offers one chip to go on at the first. The one button there is "Show my result".
- **Writing a message:** the task, then the useful phrases, open on a neutral patch, then the writing field. Nothing is folded away.
- **Audio:** a 56px ink circle to play. The plays that are left are shown as dots.
- **German text to read:** a white sheet with a hairline, 20px radius.
- **Speaking, parts 2 and 3:** one card is a small conversation of two turns, on four light screens: say your turn, look at it with your partner's reply, say your second turn after your partner's line, look at that. The card lies on the page like on the exam table: a white sheet with "Thema: …" and the word in the display face, or one large pictogram, and its English meaning below because this is practice. Under it the 56px ink circle with a microphone and a two-line text field side by side. The circle turns to the skill colour with a stop square while it listens. What is heard lands in the field and can be corrected; typing alone always works. One quiet line under the field says what is going on (listening, nothing heard, microphone not allowed). Where the sound goes is said there until the microphone was used once, and stays in the settings.
- **Speaking, part 1:** on the part page, under "Your sentences", a neutral field "Say it yourself" with the same microphone and text field. After "Check" each of the learner's sentences stands there with a check or an info mark and one plain line on what was heard. Only the word order is ever called a mistake. It gives no points.
- **Your partner:** a tinted field labelled "Your partner": a 44px ink circle to hear the line again, the German sentence and its meaning. The partner's own card is one small line under it.
- **Looking at a turn:** neutral fields in reading order: the conversation as it went, "You said" with what the rules found (the word order is the only thing they call a mistake, everything else is a question to the learner), good sentences to compare with and to hear, and the points as one row of three levels. Full points are preselected only when the rules found nothing to ask about. The bottom bar is neutral and shows the points, never "Right" or "Not right": the learner is the examiner here. The seconds until the first sound are shown as a plain sentence, never as a clock that runs.
- **Message check:** after "Check", four neutral fields in reading order: your message, what the app found (with the chip that copies everything for a chat assistant), the points, and the two sample messages. Two columns from 1100px: text and findings left, points and samples right. A row of the marking scheme shows its three levels side by side; the chosen one is filled with ink.

### Inputs
White, 14px radius, 1.5px stone edge, 48px high. Focus: 2px ink. Something that failed, such as a file that could not be read, gets a message in error red with an icon. A wrong answer in a form is not an error: ink edge and a cross with the reason. The ä ö ü ß keys are 44px rounded squares in 8% ink. They can be reached with Tab, and after a key the cursor is in the text field again.

### When something breaks
One neutral field on the empty page: the title, one calm sentence, the primary button "Load the page again" and a chip to the overview. It never shows technical details and never blames the learner. A stored value the app cannot read counts as not there, so this page is the rare exception.

### Motion in general
Only state changes move. No page transitions, nothing on keyboard shortcuts, nothing that repeats. With reduced motion set, every change is instant.

### Words
- **right** means answered right: the verdict ("Right", "Not right"), the counts ("12 right"), and the correction in a form ("Right answer: 10969").
- **true / false** translate the exam's "richtig" and "falsch" on the answer options and in instructions ("True or false?"). Never "right / wrong" for these.
- **part** is a piece of the exam (Hören Teil 2), **round** is one sitting of a few exercises, **points** are exam points. A mock exam has three **sections**, and a section is **handed in**.

## Do's and Don'ts

### Do:
- **Do** put every group on its own field and let space separate fields.
- **Do** keep one primary button per screen, in ink.
- **Do** show progress as one rounded bar that fills, with exact counts as small text and for screen readers.
- **Do** keep German in its exact spelling, with `lang="de"`.
- **Do** check new colour pairs: 4.5:1 for text, 3:1 for marks.
- **Do** respect reduced motion and keep everything usable by keyboard at 320px.

### Don't:
- **Don't** bring back a metaphor: no line, stations, tiles or maps.
- **Don't** draw progress as rows, walls or grids of small boxes, or as "N of M" text alone.
- **Don't** draw a bar with nothing in it.
- **Don't** stack headings. One title per page, one quiet label per field.
- **Don't** separate things with rules or frames.
- **Don't** use gradients, glows, glass, shadows under fields, or capitals for emphasis.
- **Don't** show streaks, countdowns, dates, missed days, goals or reminders. That includes a clock in a practice test. The one clock is in a section of a mock exam, because the exam has one, and it never stops anything.
- **Don't** fold information away. What helps is on the page; a click starts something.
- **Don't** promise a pass.
