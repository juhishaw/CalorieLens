export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export const MEALS: { key: Meal; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snacks' },
];

export type EntrySource = 'manual' | 'database' | 'photo' | 'barcode';

export interface Macros {
  protein: number;
  carbs: number;
  fat: number;
}

export interface Entry extends Macros {
  id: string;
  /** Local calendar day, YYYY-MM-DD */
  date: string;
  meal: Meal;
  name: string;
  /** Human-readable portion, e.g. "2 rotis" or "1.5 × 1 cup" */
  portion?: string;
  /** Quantity of `unit` eaten (for rescaling in the editor). */
  servings?: number;
  /** One serving, e.g. "1 roti (~35g flour)" or "g". */
  unit?: string;
  calories: number;
  /** Optional extras (grams), e.g. from a pack label or the ingredients builder. */
  sugar?: number;
  fiber?: number;
  /** For foods built from ingredients: "Oats 40 g, Milk 200 g, …". */
  ingredients?: string;
  source: EntrySource;
  createdAt: number;
}

export type NewEntry = Omit<Entry, 'id' | 'createdAt' | 'date' | 'meal'>;

/**
 * A food the user saved: a scanned product (values per 100 g) or one typed in Manual
 * (barcode = "manual:<name>", values per serving in `perServing`).
 */
export interface CustomFood {
  barcode: string;
  name: string;
  brand?: string;
  per100: { calories: number; protein: number; carbs: number; fat: number; sugar?: number; fiber?: number };
  /** Grams in one usual serving, if known. */
  servingG?: number;
  /** Manual foods entered per portion (e.g. "1 plate"): values for one serving. */
  perServing?: { calories: number; protein: number; carbs: number; fat: number; sugar?: number; fiber?: number };
  /** For foods built from ingredients. */
  ingredients?: string;
  /** Label for one serving, e.g. "1 plate". */
  servingLabel?: string;
  source: 'openfoodfacts' | 'manual';
  createdAt: number;
}

export interface Workout {
  id: string;
  /** Local calendar day, YYYY-MM-DD */
  date: string;
  type: string;
  durationMin: number;
  /** Calories burned by the activity itself (what a watch calls "active"). */
  activeKcal: number;
  /** Optional: active + resting calories during the session. */
  totalKcal?: number;
  avgHr?: number;
  steps?: number;
  distanceKm?: number;
  /** e.g. "12:01 pm" */
  startTime?: string;
  createdAt: number;
}

export type NewWorkout = Omit<Workout, 'id' | 'createdAt' | 'date'>;

/** One night's sleep, filed under the date the watch shows (the morning you woke up). */
export interface SleepLog {
  id: string;
  date: string;
  minutes: number;
  /** Watch sleep score (0–100), if known. */
  score?: number;
  /** Consistency %, if known. */
  consistency?: number;
  /** Minutes awake after sleep onset, if known. */
  wasoMin?: number;
  createdAt: number;
}

/** A person whose food is tracked on this phone. */
export interface Profile {
  id: string;
  name: string;
  createdAt: number;
}

export interface Settings {
  dailyGoal: number;
  heightCm?: number;
  weightKg?: number;
  bodyUpdatedAt?: number;
  bodySource?: 'manual' | 'health';
  heightUnit?: 'cm' | 'ft';
  // Daily macro targets in grams (unset = not tracked).
  proteinTarget?: number;
  carbsTarget?: number;
  fatTarget?: number;
  // Inputs for the target calculator.
  sex?: 'female' | 'male';
  age?: number;
  activity?: 'sedentary' | 'light' | 'moderate' | 'very';
  goal?: 'lose' | 'recomp' | 'maintain' | 'gain';
  /** Add a day's workout calories to that day's calorie goal (off: targets already include training). */
  eatBackExercise?: boolean;
  /** Nightly sleep goal in minutes (default 8 h). */
  sleepGoalMin?: number;
  /** Optional body fat % — switches BMR to Katch-McArdle (based on lean mass), which is more accurate. */
  bodyFatPct?: number;
  /** Weigh-ins, one per day, oldest first. */
  weightLog?: { date: string; kg: number }[];
  /** Daily steps goal (default 8,000). */
  stepsGoal?: number;
  /** Food preference for meal suggestions. */
  diet?: 'veg' | 'egg' | 'nonveg';
}

export const DEFAULT_SETTINGS: Settings = { dailyGoal: 2000 };
