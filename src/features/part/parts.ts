import { useMemo } from 'react';
import { availableParts, practiceItems } from '@/content/loader';
import type { Blueprint, ExamPart } from '@/content/schema';
import type { IntroductionData } from '@/core/introduction';
import { statesFor, statesOf, type ExerciseState } from '@/core/states';
import { settingsStore } from '@/db/local';
import type { Progress } from '@/db/progress';
import type { Hue } from '@/ui/hue';

/** Vocabulary and word order: practised beside the exam parts, with no exam points of their own. */
export const trainers: ExamPart[] = ['vocab', 'grammar'];

/** A part is listed when it exists. The introduction is a page of its own, without exercises. */
export const exists = (part: ExamPart): boolean => part === 'P1' || availableParts.includes(part);

const ids = new Map<ExamPart, string[]>();
export function exerciseIds(part: ExamPart): string[] {
  if (!ids.has(part)) ids.set(part, practiceItems(part).map((item) => item.id));
  return ids.get(part)!;
}

/** Every sentence of the introduction counts like an exercise. It is right as soon as the sentence is written. */
const introductionFields: (keyof IntroductionData)[] = ['name', 'age', 'country', 'city', 'languages', 'job', 'hobby'];
export const introductionStates = (data: IntroductionData): ExerciseState[] => introductionFields.map((field) => (data[field].trim() === '' ? 'open' : 'right'));

/** The states of every part's exercises, read from everything that was ever answered. */
export function usePartStates(progress: Progress | undefined): (part: ExamPart) => ExerciseState[] {
  const { introduction } = settingsStore.use();
  return useMemo(() => {
    const states = statesOf(progress?.attempts ?? []);
    const known = new Map<ExamPart, ExerciseState[]>();
    return (part: ExamPart) => {
      if (!known.has(part)) known.set(part, part === 'P1' ? introductionStates(introduction) : statesFor(exerciseIds(part), states));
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

/** Every part in the order of the exam, the trainers last. */
export const partsOf = (blueprint: Blueprint): ExamPart[] => [...skillsOf(blueprint).flatMap((skill) => skill.parts), ...trainers.filter(exists)];
