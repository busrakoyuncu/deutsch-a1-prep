import order from '../../content/course/order.json';
import { courseTopic, type CourseTopic } from './course-schema';

const files = import.meta.glob<unknown>(['/content/course/*.json', '!/content/course/order.json'], { eager: true, import: 'default' });
const byId = new Map(Object.values(files).map((file) => courseTopic.parse(file)).map((topic) => [topic.id, topic]));

/** Every topic, in the order they build on each other. */
export const course: CourseTopic[] = order.flatMap((id) => byId.get(id) ?? []);
export const courseById = (id: string): CourseTopic | undefined => byId.get(id);
