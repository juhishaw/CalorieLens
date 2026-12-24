/** Nutrition values a label lists per 100 g. Energy may be left out and is then derived from macros. */
export interface Per100 {
  calories?: number;
  protein: number;
  carbs: number;
  sugar: number;
  fat: number;
  fiber: number;
}

export interface Ingredient {
  name: string;
  grams: number;
  per100: Per100;
}

export interface Nutrition {
  calories: number;
  protein: number;
  carbs: number;
  sugar: number;
  fat: number;
  fiber: number;
}

export const ZERO: Nutrition = { calories: 0, protein: 0, carbs: 0, sugar: 0, fat: 0, fiber: 0 };

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Energy from macros (4 kcal/g protein and carbs, 9 kcal/g fat) when the label's energy is missing. */
export const kcalOf = (p: Per100) =>
  p.calories && p.calories > 0 ? p.calories : p.protein * 4 + p.carbs * 4 + p.fat * 9;

/** Nutrition for `grams` of something with these per-100 g values. */
export function forGrams(p: Per100, grams: number): Nutrition {
  const f = grams / 100;
  return {
    calories: kcalOf(p) * f,
    protein: p.protein * f,
    carbs: p.carbs * f,
    sugar: p.sugar * f,
    fat: p.fat * f,
    fiber: p.fiber * f,
  };
}

export const add = (a: Nutrition, b: Nutrition): Nutrition => ({
  calories: a.calories + b.calories,
  protein: a.protein + b.protein,
  carbs: a.carbs + b.carbs,
  sugar: a.sugar + b.sugar,
  fat: a.fat + b.fat,
  fiber: a.fiber + b.fiber,
});

export const scale = (n: Nutrition, k: number): Nutrition => ({
  calories: n.calories * k,
  protein: n.protein * k,
  carbs: n.carbs * k,
  sugar: n.sugar * k,
  fat: n.fat * k,
  fiber: n.fiber * k,
});

export const rounded = (n: Nutrition): Nutrition => ({
  calories: Math.round(n.calories),
  protein: round1(n.protein),
  carbs: round1(n.carbs),
  sugar: round1(n.sugar),
  fat: round1(n.fat),
  fiber: round1(n.fiber),
});

/** Sum of all ingredients (whole recipe). */
export const recipeTotal = (list: Ingredient[]) =>
  list.reduce((acc, i) => (i.grams > 0 ? add(acc, forGrams(i.per100, i.grams)) : acc), ZERO);

/** "Oats 40 g, Milk 200 g" */
export const describe = (list: Ingredient[]) =>
  list
    .filter((i) => i.name.trim() && i.grams > 0)
    .map((i) => `${i.name.trim()} ${Math.round(i.grams)} g`)
    .join(', ');
