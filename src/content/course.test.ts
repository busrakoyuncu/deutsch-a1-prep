import { describe, expect, it } from 'vitest';
import { course, courseById } from './course';
import { countedIn } from './course-schema';

describe('the A1 topics', () => {
  it('begin with the letters and cover both halves of A1', () => {
    expect(course[0]?.id).toBe('alphabet');
    expect(course.filter(({ level }) => level === 'A1.1').length).toBe(26);
    expect(course.filter(({ level }) => level === 'A1.2').length).toBe(26);
  });
  it('leave out no point of grammar that A1 asks for', () => {
    const points = [
      'alphabet', 'introducing', 'persons', 'questions', 'articles', 'plural', 'accusative', 'can', 'clock', 'week', 'travel', 'past-haben', 'past-sein',
      'directions', 'where', 'dative-verbs', 'possessive', 'put', 'appointments', 'plans', 'prepositions', 'body', 'imperative', 'household', 'past-more', 'rules', 'clothes', 'compare', 'because', 'celebrations',
    ];
    for (const id of points) expect(courseById(id), id).toBeDefined();
  });
  it('count every exercise once', () => {
    const ids = course.flatMap(countedIn);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
