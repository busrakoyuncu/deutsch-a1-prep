import type { Blueprint, ExamPart } from '@/content/schema';

export type PartPoints = Partial<Record<ExamPart, number>>;

export interface ModuleResult {
  id: string;
  name: string;
  points: number;
  max: number;
}

export interface ExamResult {
  raw: number;
  /** The number the provider reports: out of 60 at telc, out of 100 at Goethe. */
  reported: number;
  reportedTotal: number;
  passed: boolean;
  grade: string;
  modules: ModuleResult[];
}

/** Rounds 0.5 up, as both providers do. The small offset absorbs floating point noise such as 59.49999. */
export function roundHalfUp(value: number): number {
  return Math.floor(value + 0.5 + 1e-9);
}

/** Every module counts towards one total, so a strong module makes up for a weak one. */
export function scoreExam(blueprint: Blueprint, partPoints: PartPoints): ExamResult {
  const { conversion } = blueprint;
  const modules = blueprint.blocks
    .flatMap((block) => block.modules)
    .map((module): ModuleResult => {
      let points = 0;
      let max = 0;
      for (const part of module.parts) {
        const earned = Math.min(Math.max(partPoints[part.id] ?? 0, 0), part.points);
        points += conversion?.roundParts.includes(part.id) ? roundHalfUp(earned) : earned;
        max += part.points;
      }
      if (conversion?.roundModules.includes(module.id)) points = roundHalfUp(points);
      return { id: module.id, name: module.name, points, max };
    });

  const raw = modules.reduce((sum, module) => sum + module.points, 0);
  const reported = conversion ? roundHalfUp(raw * conversion.factor) : raw;
  const grade = [...blueprint.grades].sort((a, b) => b.min - a.min).find((g) => reported >= g.min);

  return {
    raw,
    reported,
    reportedTotal: blueprint.reportedTotal,
    passed: reported >= blueprint.pass,
    grade: grade?.label ?? '',
    modules,
  };
}

export type ContentLevel = 0 | 1.5 | 3;
export type StyleLevel = 0 | 0.5 | 1;

export interface MessageRubric {
  content: [ContentLevel, ContentLevel, ContentLevel];
  style: StyleLevel;
}

export const MESSAGE_MAX = 10;

/** Official marking for the short message: three content points of up to 3, plus 1 for greeting and closing. */
export function scoreMessage(rubric: MessageRubric): number {
  return rubric.content.reduce<number>((sum, level) => sum + level, 0) + rubric.style;
}

export function partPointsOf(blueprint: Blueprint, part: ExamPart): number {
  for (const block of blueprint.blocks) {
    for (const module of block.modules) {
      const found = module.parts.find((p) => p.id === part);
      if (found) return found.points;
    }
  }
  return 0;
}

/** How often a recording may be played in the exam. */
export const playsOf = (blueprint: Blueprint, part: ExamPart): number =>
  blueprint.blocks.flatMap((block) => block.modules.flatMap((module) => module.parts)).find(({ id }) => id === part)?.plays ?? 1;
