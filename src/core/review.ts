/** One exercise that was answered before. */
interface Seen { id: string; place: string; wrong: boolean; at: number }

/**
 * Exercises for a mixed review, taken only from those that were answered before. First the ones whose last answer was
 * wrong, then the ones that were not seen for the longest time. The places take turns, so a review never is one topic only.
 * Time only puts things in order. How long ago something was is never used.
 */
export function pickReview(answers: { exerciseId: string; at: number; points: number; maxPoints: number }[], placeOf: (id: string) => string | undefined, size: number): string[] {
  const seen = new Map<string, Seen>();
  for (const { exerciseId: id, at, points, maxPoints } of answers) {
    const place = placeOf(id);
    if (place === undefined || (seen.get(id)?.at ?? -1) > at) continue;
    seen.set(id, { id, place, at, wrong: points < maxPoints });
  }
  const inTurns = (items: Seen[]): string[] => {
    const places = new Map<string, Seen[]>();
    for (const item of [...items].sort((a, b) => a.at - b.at)) places.set(item.place, [...(places.get(item.place) ?? []), item]);
    const rows = [...places.values()];
    const most = Math.max(0, ...rows.map((row) => row.length));
    return Array.from({ length: most }, (_, i) => rows.flatMap((row) => row[i]?.id ?? [])).flat();
  };
  const all = [...seen.values()];
  return [...inTurns(all.filter(({ wrong }) => wrong)), ...inTurns(all.filter(({ wrong }) => !wrong))].slice(0, size);
}
