import { useMemo, useSyncExternalStore } from 'react';
import { availableParts, practiceItems } from '@/content/loader';
import type { Blueprint, ExamPart } from '@/content/schema';
import type { IntroductionData } from '@/core/introduction';
import { tilesOf, tileStates, type TileState } from '@/core/tiles';
import { settingsStore } from '@/db/local';
import type { Progress } from '@/db/progress';
import type { Hue } from '@/ui/hue';

/** Vocabulary and word order: the stone line next to the exam. */
export const trainers: ExamPart[] = ['vocab', 'grammar'];

/** A part appears on the line when it exists. The introduction is a page of its own, without exercises. */
export const exists = (part: ExamPart): boolean => part === 'P1' || availableParts.includes(part);

const ids = new Map<ExamPart, string[]>();
export function exerciseIds(part: ExamPart): string[] {
  if (!ids.has(part)) ids.set(part, practiceItems(part).map((item) => item.id));
  return ids.get(part)!;
}

/** Every sentence of the introduction is one tile. It is whole as soon as the sentence is written. */
const introductionFields: (keyof IntroductionData)[] = ['name', 'age', 'country', 'city', 'languages', 'job', 'hobby'];
export const introductionTiles = (data: IntroductionData): TileState[] => introductionFields.map((field) => (data[field].trim() === '' ? 'open' : 'whole'));

/** The tiles of every station, read from everything that was ever answered. */
export function useTiles(progress: Progress | undefined): (part: ExamPart) => TileState[] {
  const { introduction } = settingsStore.use();
  return useMemo(() => {
    const states = tileStates(progress?.attempts ?? []);
    const known = new Map<ExamPart, TileState[]>();
    return (part: ExamPart) => {
      if (!known.has(part)) known.set(part, part === 'P1' ? introductionTiles(introduction) : tilesOf(exerciseIds(part), states));
      return known.get(part)!;
    };
  }, [progress, introduction]);
}

export interface Skill {
  id: Hue;
  /** The German name, as on the answer sheet. */
  name: string;
  parts: ExamPart[];
}

/** The four skills with the parts that exist, in the order of the exam. */
export const skillsOf = (blueprint: Blueprint): Skill[] =>
  blueprint.blocks
    .flatMap((block) => block.modules)
    .map((module) => ({ id: module.id as Hue, name: module.name, parts: module.parts.map((part) => part.id).filter(exists) }))
    .filter((skill) => skill.parts.length > 0);

/** Every station in the order of the line, the trainers last. */
export const lineOf = (blueprint: Blueprint): ExamPart[] => [...skillsOf(blueprint).flatMap((skill) => skill.parts), ...trainers.filter(exists)];

const desktop = '(min-width: 68.75rem)';
/** True from 1100px, where the line runs across the page. */
export function useDesktop(): boolean {
  return useSyncExternalStore(
    (listener) => {
      const query = window.matchMedia(desktop);
      query.addEventListener('change', listener);
      return () => query.removeEventListener('change', listener);
    },
    () => window.matchMedia(desktop).matches,
  );
}
