import { DIET_ALLOWS, RECIPES, type Diet, type Recipe } from './recipes';
import { computeTargets, type Goal } from './targets';
import type { Meal, Settings } from './types';

export const SLOT_ORDER: Meal[] = ['breakfast', 'lunch', 'snack', 'dinner'];
const SLOT_SHARE: Record<Meal, number> = { breakfast: 0.25, lunch: 0.3, snack: 0.15, dinner: 0.3 };
const PROTEIN_PER_KG: Record<Goal, number> = { lose: 1.6, maintain: 1.2, recomp: 2, gain: 1.6 };

/**
 * Calories and protein for a day on `goal`. Uses the full calculator when the person's body
 * stats are known; otherwise shifts their saved daily goal (treated as their current plan).
 */
export function dayTargets(s: Settings, goal: Goal): { calories: number; protein: number } {
  if (s.sex && s.age && s.heightCm && s.weightKg && s.activity) {
    const t = computeTargets({ sex: s.sex, age: s.age, heightCm: s.heightCm, weightKg: s.weightKg, activity: s.activity, goal });
    return { calories: t.calories, protein: t.protein };
  }
  const current = s.goal ?? 'maintain';
  const maintenance = current === 'lose' ? s.dailyGoal + 500 : current === 'gain' ? s.dailyGoal - 300 : s.dailyGoal;
  const floor = s.sex === 'male' ? 1500 : 1200;
  const calories =
    goal === current
      ? s.dailyGoal
      : Math.max(floor, Math.round((goal === 'lose' ? maintenance - 500 : goal === 'gain' ? maintenance + 300 : maintenance) / 10) * 10);
  const protein =
    goal === current && s.proteinTarget
      ? s.proteinTarget
      : s.weightKg
        ? Math.round(s.weightKg * PROTEIN_PER_KG[goal])
        : Math.round((calories * 0.25) / 4);
  return { calories, protein };
}

/** Split what's left of the day across the meals still to eat. */
export function slotBudgets(remainingKcal: number, slots: Meal[]): Record<Meal, number> {
  const total = slots.reduce((s, m) => s + SLOT_SHARE[m], 0) || 1;
  const out = { breakfast: 0, lunch: 0, snack: 0, dinner: 0 } as Record<Meal, number>;
  for (const m of slots) out[m] = Math.max(0, Math.round((remainingKcal * SLOT_SHARE[m]) / total));
  return out;
}

/**
 * Best recipes for a meal slot: close to the calorie budget, rich in protein, and shaped by the
 * goal (losing avoids overshooting and dense foods; gaining prefers hitting or beating the budget).
 * `meatMealsSoFar` nudges later meals toward other protein sources.
 */
export function rankRecipes(slot: Meal, budget: number, goal: Goal, diet: Diet, meatMealsSoFar = 0): Recipe[] {
  const allowed = DIET_ALLOWS[diet];
  const b = Math.max(budget, 120);
  const proteinWeight: Record<Goal, number> = { lose: 1, recomp: 1, maintain: 0.5, gain: 0.4 };
  const score = (r: Recipe) => {
    const proteinShare = (r.protein * 4) / r.calories; // 0–0.6ish
    let s = Math.abs(r.calories - b) / b;
    s -= proteinWeight[goal] * proteinShare;
    if (goal === 'lose' && r.calories > b * 1.1) s += 1;
    if (goal === 'lose' && r.tags.includes('calorie-dense')) s += 0.6;
    if (goal !== 'lose' && r.calories < b * 0.85) s += 0.3;
    if (goal === 'gain' && r.calories < b * 0.8) s += 0.3;
    if (goal === 'gain' && r.tags.includes('calorie-dense')) s -= 0.25;
    // Vary protein sources across the day rather than meat at every meal.
    if (r.diet === 'nonveg') s += 0.25 * meatMealsSoFar;
    return s;
  };
  return RECIPES.filter((r) => r.slots.includes(slot) && allowed.includes(r.diet)).sort((a, b2) => score(a) - score(b2));
}

/**
 * One recipe per slot. `offset` picks the n-th best option per slot (for Swap); a recipe is never
 * repeated within the day, and meat meals push later slots toward other protein sources.
 */
export function pickPlan(
  slots: Meal[],
  budgets: Record<Meal, number>,
  goal: Goal,
  diet: Diet,
  offset: Record<Meal, number>,
): { slot: Meal; recipe?: Recipe; options: number }[] {
  const used = new Set<string>();
  let meatMeals = 0;
  return slots.map((slot) => {
    const ranked = rankRecipes(slot, budgets[slot], goal, diet, meatMeals).filter((r) => !used.has(r.id));
    const recipe = ranked.length ? ranked[offset[slot] % ranked.length] : undefined;
    if (recipe) used.add(recipe.id);
    if (recipe?.diet === 'nonveg') meatMeals += 1;
    return { slot, recipe, options: ranked.length };
  });
}
