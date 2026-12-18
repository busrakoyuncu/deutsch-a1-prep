import raw from '../../content/notes.json';
import { notes, type ExamPart, type Note } from './schema';

const all = notes.parse(raw);

/** The work notes of a station. Checked by `npm run content:check`, like every other content file. */
export const notesOf = (part: ExamPart): Note[] => all[part] ?? [];
