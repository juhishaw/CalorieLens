import { entryFromFood, findFood } from './foods';
import type { Entry, Meal, SleepLog } from './types';

/**
 * One-time import of days logged outside the app (e.g. dictated to Claude).
 * Each import has its own storage flag, so it is applied once per device and
 * never re-added after the user edits or deletes those entries.
 */
export interface SeedDay {
  flag: string;
  date: string;
  items: [foodName: string, servings: number, meal: Meal, portion?: string][];
  /** Add to the day instead of replacing its earlier import (keeps any edits made in the app). */
  append?: boolean;
}

/** One sleep log per date: later logs replace earlier ones for the same date. */
export function mergeSleeps(current: SleepLog[], incoming: SleepLog[]): SleepLog[] {
  const dates = new Set(incoming.map((s) => s.date));
  return [...current.filter((s) => !dates.has(s.date)), ...incoming].sort((a, b) => a.date.localeCompare(b.date));
}

export function buildSeedEntries(day: SeedDay): Entry[] {
  const [y, m, d] = day.date.split('-').map(Number);
  const base = new Date(y, m - 1, d, 8, 0).getTime();
  return day.items.map(([name, servings, meal, portion], i) => {
    const food = findFood(name);
    if (!food) throw new Error(`Seed food not in database: ${name}`);
    return {
      ...entryFromFood(food, servings, portion),
      id: `${day.flag}-${i}`,
      date: day.date,
      meal,
      createdAt: base + i * 60_000,
    };
  });
}
