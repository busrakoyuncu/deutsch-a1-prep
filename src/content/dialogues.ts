import raw from '../../content/course-more/dialogues.json';
import { dialogue, type Dialogue } from './course-more';

const dialogues = new Map(Object.entries(raw).map(([topic, one]) => [topic, dialogue.parse(one)]));
export const dialogueOf = (topic: string): Dialogue | undefined => dialogues.get(topic);
