import type { ReactNode } from 'react';
import { course } from '@/content/course';
import { countedIn, type CourseItem, type CoursePair } from '@/content/course-schema';
import { Card } from '@/ui/Card';
import { ExtraKeys } from '@/ui/ExtraKeys';

/** Which topic an exercise belongs to. */
export const topicOf: ReadonlyMap<string, string> = new Map(course.flatMap((topic) => countedIn(topic).map((id) => [id, topic.id] as const)));
export const pairById: ReadonlyMap<string, CoursePair> = new Map(course.flatMap(({ match }) => match.map((pair) => [pair.id, pair] as const)));
export const itemById: ReadonlyMap<string, CourseItem> = new Map(course.flatMap(({ fill, build, hear, write, mixed }) => [...fill, ...build, ...hear, ...write, ...mixed].map((item) => [item.id, item] as const)));

/** So many pairs lie on the table at once. More would be a search and not an exercise. */
const PAIRS = 6;
export const inSets = <T,>(items: T[]): T[][] => {
  const sets = Math.ceil(items.length / PAIRS);
  const size = Math.ceil(items.length / sets);
  return Array.from({ length: sets }, (_, i) => items.slice(i * size, (i + 1) * size));
};

/** One kind of exercise as a field: what to do, the German letters where something is typed, and the exercises. */
export function Group({ label, task, keys = false, children }: { label: string; task: string; keys?: boolean; children: ReactNode }) {
  return (
    <Card label={label} hue="topics" tint>
      <p className="text-aside">{task}</p>
      {keys && <div data-keys className="sticky top-2 z-10 mt-3 w-fit rounded-2xl bg-raised p-1"><ExtraKeys /></div>}
      <div className="mt-4 grid grid-cols-1 gap-1.5">{children}</div>
    </Card>
  );
}
