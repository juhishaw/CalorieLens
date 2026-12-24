export type Sex = 'female' | 'male';
export type Activity = 'sedentary' | 'light' | 'moderate' | 'very';
export type Goal = 'lose' | 'recomp' | 'maintain' | 'gain';

export const ACTIVITY: Record<Activity, { label: string; detail: string; factor: number }> = {
  sedentary: { label: 'Desk', detail: 'Mostly sitting, little exercise', factor: 1.2 },
  light: { label: 'Light', detail: 'Walks or light exercise 1–3 days/week', factor: 1.375 },
  moderate: { label: 'Active', detail: 'Exercise 3–5 days/week', factor: 1.55 },
  very: { label: 'Very', detail: 'Hard exercise 6–7 days/week', factor: 1.725 },
};

export const GOAL: Record<Goal, { label: string; detail: string }> = {
  lose: { label: 'Lose', detail: '≈500 kcal/day below maintenance (~0.5 kg/week)' },
  recomp: { label: 'Recomp', detail: 'Maintenance calories + high protein (2 g/kg) to lose fat and build muscle at the same weight' },
  maintain: { label: 'Maintain', detail: 'Eat at maintenance' },
  gain: { label: 'Gain', detail: '≈300 kcal/day above maintenance (lean gain)' },
};

export interface Targets {
  bmr: number;
  maintenance: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/**
 * Mifflin-St Jeor BMR (or Katch-McArdle when body fat % is known) × activity factor, adjusted for the goal.
 * Protein by body weight (more when losing/gaining, most for recomposition), fat at 25% of calories,
 * carbs fill the rest.
 */
export function computeTargets(p: {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
  goal: Goal;
  /** Optional: with body fat %, BMR uses Katch-McArdle (lean mass), which suits muscular or high-fat bodies better. */
  bodyFatPct?: number;
}): Targets {
  const leanKg = p.bodyFatPct && p.bodyFatPct >= 3 && p.bodyFatPct <= 60 ? p.weightKg * (1 - p.bodyFatPct / 100) : null;
  const bmr = leanKg
    ? 370 + 21.6 * leanKg
    : 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const maintenance = bmr * ACTIVITY[p.activity].factor;
  const floor = p.sex === 'male' ? 1500 : 1200;
  const raw = p.goal === 'lose' ? maintenance - 500 : p.goal === 'gain' ? maintenance + 300 : maintenance;
  const calories = Math.round(Math.max(raw, floor) / 10) * 10;

  const proteinPerKg = p.goal === 'recomp' ? 2 : p.goal === 'maintain' ? 1.2 : 1.6;
  const protein = Math.round(p.weightKg * proteinPerKg);
  const fat = Math.round((calories * 0.25) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));

  return { bmr: Math.round(bmr), maintenance: Math.round(maintenance), calories, protein, carbs, fat };
}

/** Calories implied by macro grams (4 / 4 / 9 kcal per g). */
export const kcalFromMacros = (protein: number, carbs: number, fat: number) => protein * 4 + carbs * 4 + fat * 9;
