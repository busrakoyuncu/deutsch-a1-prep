import Dexie, { type EntityTable } from 'dexie';
import type { Attempt, Review } from '@/core/types';

export class AppDatabase extends Dexie {
  attempts!: EntityTable<Attempt, 'id'>;
  reviews!: EntityTable<Review, 'id'>;

  constructor(name = 'german-a1') {
    super(name);
    this.version(1).stores({ attempts: 'id, at', reviews: 'id, at' });
  }
}

export const db = new AppDatabase();
