/**
 * One-time data imports. Empty here, so the app starts blank.
 *
 * To import your own data, create `seed.local.ts` next to this file with the same exports. It is
 * git-ignored, and metro.config.js uses it instead of this file except in the public edition.
 */
import type { SeedDay } from './imports';
import type { Entry, Settings, SleepLog, Workout } from './types';

export const OWNER_NAME = 'Me';
export const SEED_DAYS: SeedDay[] = [];
export const ENTRY_FIXES: {
  flag: string;
  name: string;
  old: Pick<Entry, 'calories'>;
  set: Pick<Entry, 'calories' | 'protein' | 'carbs' | 'fat'> & { portion: string; name?: string };
}[] = [];
export const WORKOUT_SEEDS: Workout[] = [];
export const SETTINGS_SEEDS: { flag: string; patch: Partial<Settings> }[] = [];
export const PROFILE_SEEDS: {
  flag: string;
  profileName: string;
  settings?: Partial<Settings>;
  workouts?: Workout[];
  days?: { date: string; items: SeedDay['items'] }[];
  sleeps?: SleepLog[];
}[] = [];
export const SLEEP_SEEDS: SleepLog[] = [];
