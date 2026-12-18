/**
 * Progress as tiles. One tile is one exercise: open, half (tried) or whole (answered right at least once).
 * A tile never goes back, so everything here only looks for the best answer ever given.
 */
export type TileState = 'open' | 'half' | 'whole';

/** What the tiles need to know about an answer. Exam answers and civics answers both fit. */
export interface Answer {
  exerciseId: string;
  points: number;
  maxPoints: number;
  selfRated?: boolean;
}

/** A self-rated task (a message, a spoken answer, a word) counts as right from this share of its points. */
export const SELF_RATED_SHARE = 0.6;

const rank: Record<TileState, number> = { open: 0, half: 1, whole: 2 };
const better = (a: TileState, b: TileState): TileState => (rank[a] >= rank[b] ? a : b);

/** What one answer makes of a tile. A checked exercise needs everything right, in that one attempt. */
export function stateOf({ points, maxPoints, selfRated = false }: Omit<Answer, 'exerciseId'>): TileState {
  if (maxPoints <= 0) return 'half';
  return (selfRated ? points / maxPoints >= SELF_RATED_SHARE : points >= maxPoints) ? 'whole' : 'half';
}

/** The tile of every exercise that was ever answered. */
export function tileStates(answers: Answer[]): Map<string, TileState> {
  const states = new Map<string, TileState>();
  for (const answer of answers) states.set(answer.exerciseId, better(states.get(answer.exerciseId) ?? 'open', stateOf(answer)));
  return states;
}

/** The tiles of one station, in the order of its exercises. */
export const tilesOf = (ids: string[], states: Map<string, TileState>): TileState[] => ids.map((id) => states.get(id) ?? 'open');

export interface TileCount {
  whole: number;
  half: number;
  open: number;
  total: number;
}

export function countTiles(tiles: TileState[]): TileCount {
  const count = { whole: 0, half: 0, open: 0, total: tiles.length };
  for (const tile of tiles) count[tile] += 1;
  return count;
}

/** Share of whole tiles, from 0 to 1. */
export const shareOf = (tiles: TileState[]): number => (tiles.length === 0 ? 0 : countTiles(tiles).whole / tiles.length);

export const isComplete = (tiles: TileState[]): boolean => tiles.length > 0 && tiles.every((tile) => tile === 'whole');

const GROUP_SIZES = [2, 5, 10, 20, 50];

/**
 * A row on a home page has room for `most` tiles. A longer station shows one tile for every 2, 5 or 10 exercises there:
 * whole when all of them are whole, half when any of them was started. Its own page shows every tile.
 */
export function groupTiles(tiles: TileState[], most = 30): TileState[] {
  if (tiles.length <= most) return tiles;
  const size = GROUP_SIZES.find((candidate) => Math.ceil(tiles.length / candidate) <= most) ?? Math.ceil(tiles.length / most);
  const groups: TileState[] = [];
  for (let start = 0; start < tiles.length; start += size) {
    const group = tiles.slice(start, start + size);
    groups.push(group.every((tile) => tile === 'whole') ? 'whole' : group.some((tile) => tile !== 'open') ? 'half' : 'open');
  }
  return groups;
}

/**
 * The answers as they were before a round: for every result of the round, its newest answer is taken away again.
 * Used at the end of a round to see which tiles are new.
 */
export function withoutRound<T extends Answer & { at: number }>(answers: T[], roundIds: string[]): T[] {
  const left = [...answers].sort((a, b) => b.at - a.at);
  for (const id of roundIds) {
    const index = left.findIndex((answer) => answer.exerciseId === id);
    if (index >= 0) left.splice(index, 1);
  }
  return left;
}

/** A tile after some more results, which may not be in the log yet. */
export function withResults(states: Map<string, TileState>, results: Answer[]): Map<string, TileState> {
  const after = new Map(states);
  for (const result of results) after.set(result.exerciseId, better(after.get(result.exerciseId) ?? 'open', stateOf(result)));
  return after;
}

/**
 * Where the learner stopped: the station of an open round, or else the one practised last. When that one is complete,
 * the next station on the line that is not. Time only puts things in order here. How long ago something was is never used.
 */
export function whereAmI<S extends string>({ line, visits, open, complete }: {
  /** All stations, in the order of the line. */
  line: S[];
  /** Every answer given, with its station. */
  visits: { station: S; at: number }[];
  /** Stations with a round that was begun and not finished, the latest first. */
  open: S[];
  complete: (station: S) => boolean;
}): { station: S | undefined; first: boolean; before: S[] } {
  const known = new Set(line);
  const recent = [...new Set([...visits].sort((a, b) => b.at - a.at).map((visit) => visit.station))].filter((station) => known.has(station));
  const resting = open.find((station) => known.has(station));
  let station = resting ?? recent[0];
  if (station !== undefined && resting === undefined && complete(station)) {
    const start = line.indexOf(station);
    station = line.map((_, i) => line[(start + 1 + i) % line.length]!).find((next) => !complete(next)) ?? station;
  }
  if (station === undefined) return { station: line[0], first: true, before: [] };
  return { station, first: false, before: recent.filter((other) => other !== station).slice(0, 2) };
}
