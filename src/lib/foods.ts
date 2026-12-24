import { IS_PUBLIC } from './edition';
import type { CustomFood, NewEntry } from './types';

/**
 * Built-in food database. Values are typical per-serving estimates
 * (kcal, grams of protein / carbs / fat) — good enough for everyday tracking.
 */
export interface Food {
  name: string;
  serving: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  category: string;
  sugar?: number;
  fiber?: number;
  ingredients?: string;
}

type Row = [name: string, serving: string, kcal: number, p: number, c: number, f: number];

const groups: Record<string, Row[]> = {
  // Everyday picks — listed first so they top the dropdown.
  [IS_PUBLIC ? 'Popular' : 'My Usuals']: [
    ['Greek Yogurt Granola Bowl (Yogabar, pomegranate, seeds, honey)', '3 heaped spoons Milky Mist Greek yogurt + small bowl Yogabar granola (~40g) + medium bowl pomegranate + 2 spoons Farmley seed mix + honey drizzle', 501, 17.8, 65.2, 20.4],
    ['Yogabar Granola', 'small bowl (~40g)', 185, 4.5, 26, 7],
    ['Milky Mist Greek Yogurt (plain)', '3 heaped spoons (~60g)', 47, 4.8, 2.7, 1.8],
    ['Farmley Seed Mix', '1 spoon (~10g)', 61, 3, 1.4, 4.9],
    ['Epigamia Greek Yogurt (unflavoured)', '3 heaped spoons (~60g)', 54, 4.2, 3, 3],
    ['Masala Oats (₹10 sachet)', '1 sachet (~38g) cooked in water', 150, 4.5, 24, 4],
    ['Date & Nut Bite', '1 bite (20g) — dates, almonds, cashews, pistachios, ghee, honey', 86, 2.3, 13, 3.1],
    ['Dal (big bowl)', '1 large bowl (~250g)', 290, 15, 37, 10],
    ['Aloo Gobhi Matar Sabzi', '1 medium bowl (~150g)', 180, 5, 22, 9],
    ['Ragi Chips (Open Secret, small pack)', '1 small pack (~30g)', 140, 2.5, 19, 6],
    ['Wedel Dark Chocolate (Espresso filling)', '1 piece / cube (10g)', 53, 0.6, 4.9, 3.3],
    ['Cheeku / Sapota', '1 medium (~100g)', 83, 0.4, 20, 1.1],
    ['Beetroot', '1 medium (~80g)', 35, 1.3, 8, 0.1],
    ['Creatine (ON Micronised)', '5 g', 0, 0, 0, 0],
    ['OZiva Collagen Builder (plant-based)', '1 scoop (6g)', 20, 0.3, 4.5, 0.1],
    ["Protein Chips (Baker's Dozen, Korean Chilli)", '1 pack (45g)', 193, 10, 29, 4],
    ['Whey Protein (ON Gold Standard, Double Rich Chocolate)', '1 scoop (30.4g)', 116, 24, 3, 0.9],
    ['Veg Upma with Maggi Masala', '1 medium cup (~40g rava, 1 tsp oil, onion, capsicum, tomato, chillies)', 255, 7, 41, 6.5],
    ['Avocado', '¼ fruit (~40g)', 64, 0.8, 3.4, 5.9],
    ['Button Mushrooms', '7–8 mushrooms (~110g)', 24, 3.4, 3.6, 0.4],
    ['Olive Oil', '1 tsp (5ml)', 40, 0, 0, 4.5],
    ['Brown Bread (Harvest Gold)', '1 slice (~25g)', 54, 2.1, 10.9, 0.2],
    ['Chicken Salami Spicy (Carnivore)', '1 slice (~20g)', 40, 2.6, 0.3, 3.2],
    ['Peanut Butter (Chocolate)', '1 tbsp (16g)', 95, 4, 4, 7.5],
    ['Veg Upma (no oil)', '5 spoons (~125g) with veggies & Maggi masala', 163, 5, 32, 1],
    ['Cucumber', '1 medium (~200g)', 30, 1.3, 7, 0.2],
    ['Hully Gully Corn Puffs (Golden Pack)', '1 pack (120g)', 546, 8.4, 78.5, 22.1],
    ['Mayo Spread (peri-peri + mint)', '1 tbsp total (~15g)', 90, 0.2, 1.5, 9.3],
    ['Diet Mixture (roasted namkeen)', 'small bowl (~40g)', 180, 6, 24, 7],
    ['Egg White (boiled)', '1 large egg', 17, 3.6, 0.2, 0.1],
    ['Durum Wheat Spaghetti (Borges)', '60 g dry (~1½ cups cooked)', 215, 7.8, 43.2, 0.9],
    ['Spinach (cooked)', 'a little (~30g raw)', 7, 0.9, 1.1, 0.1],
    ['Milk (full cream)', '1 glass (250ml)', 220, 8, 11.8, 15],
    ['Veg Poha with Peanuts (olive oil)', 'small plate (~35g dry poha, veggies, ~1 tbsp peanuts, 1 tsp oil)', 242, 5.4, 32.6, 9.7],
    ['Overnight Oats', '4 spoons oats (~40g) soaked in ~100ml full-cream milk', 238, 8.5, 31.7, 8.8],
    ['Sugar (white)', '1 packet (5g)', 20, 0, 5, 0],
    ['Chole Chawal', 'small plate (~110g chole + ~¾ cup rice)', 334, 10.5, 57.8, 6.3],
    ['Rice Chilla with Veggies', '1 chilla (~25g rice flour, veggies, ½ tsp oil)', 120, 2.2, 22, 2.8],
    ['ABC Juice (apple, beetroot, tomato, ginger)', '1 glass (~250ml)', 120, 2.2, 28, 0.4],
    ['Multigrain Roti (jowar, ragi, besan, oats, bajra)', '1 roti (~35g flour, no ghee)', 120, 4, 22, 1.5],
    ['Aloo Beans Sabzi', '1 bowl (~150g)', 150, 3.5, 18, 7.5],
    ['Green Tea', '1 cup', 2, 0, 0.5, 0],
    ['Bingo Mad Angles (Very Peri Peri)', '1 pack (36g)', 194, 2.3, 20.5, 11.9],
    ['Quinoa Khichdi with Veggies', '1 bowl (~50g quinoa + 20g moong dal, 1 tsp oil)', 320, 12.5, 49, 7.5],
    ['Cold Coffee (toned milk)', '1 glass (~200ml milk)', 100, 6.4, 9.6, 3.6],
  ],
  'Seeds & Nuts': [
    ['Mixed Seeds (pumpkin, sunflower, flax, chia)', '1 tbsp (10g)', 55, 2.3, 2, 4.5],
    ['Chia Seeds', '1 tbsp (12g)', 58, 2, 5, 3.7],
    ['Flax Seeds', '1 tbsp (10g)', 53, 1.8, 2.9, 4.2],
    ['Pumpkin Seeds', '1 tbsp (10g)', 56, 3, 1.1, 4.9],
    ['Sunflower Seeds', '1 tbsp (10g)', 58, 2.1, 2, 5.1],
    ['Melon Seeds (Magaz)', '1 tbsp (10g)', 56, 2.8, 1.5, 4.7],
    ['Sesame Seeds (Til)', '1 tbsp (9g)', 52, 1.6, 2.1, 4.5],
    ['Almonds', '10 pieces', 70, 2.6, 2.6, 6],
    ['Cashews', '10 pieces', 90, 3, 5, 7],
    ['Walnuts', '5 halves', 65, 1.5, 1.4, 6.5],
    ['Pistachios', '10 pieces (7g)', 40, 1.4, 2, 3.2],
    ['Hazelnuts', '10 pieces (14g)', 88, 2, 2.3, 8.5],
    ['Brazil Nut', '1 piece (5g)', 33, 0.7, 0.6, 3.3],
    ['Peanuts (roasted)', '30 g', 170, 7, 5, 14],
    ['Mixed Nuts', '30 g', 175, 5, 6, 15],
    ['Trail Mix (nuts + dried fruit)', '30 g', 140, 4, 13, 9],
    ['Raisins', '1 tbsp (10g)', 30, 0.3, 8, 0],
    ['Granola', '¼ cup (30g)', 135, 3, 19, 5.5],
    ['Honey', '1 tsp (7g)', 21, 0, 5.8, 0],
  ],
  'Indian': [
    ['Roti / Chapati', '1 medium (40g)', 120, 3, 18, 3.7],
    ['Phulka (no ghee)', '1 piece (30g)', 85, 3, 17, 0.5],
    ['Paratha (plain)', '1 piece', 260, 5, 36, 10],
    ['Aloo Paratha', '1 piece', 300, 6, 42, 12],
    ['Naan', '1 piece', 260, 9, 45, 5],
    ['Butter Naan', '1 piece', 320, 9, 46, 11],
    ['Puri', '1 piece', 100, 1.5, 11, 5.5],
    ['Steamed Rice', '1 cup cooked (160g)', 205, 4, 45, 0.4],
    ['Jeera Rice', '1 cup', 240, 4, 44, 5],
    ['Veg Biryani', '1 plate (250g)', 350, 8, 55, 11],
    ['Chicken Biryani', '1 plate (300g)', 500, 25, 60, 17],
    ['Dal Tadka', '1 bowl (150g)', 180, 9, 22, 6],
    ['Dal Makhani', '1 bowl (150g)', 280, 10, 25, 15],
    ['Rajma', '1 bowl (150g)', 210, 10, 30, 6],
    ['Chole', '1 bowl (150g)', 240, 10, 32, 8],
    ['Sambar', '1 bowl (150g)', 140, 6, 20, 4],
    ['Rasam', '1 bowl', 60, 2, 9, 2],
    ['Palak Paneer', '1 bowl (150g)', 280, 13, 10, 21],
    ['Paneer Butter Masala', '1 bowl (150g)', 380, 14, 14, 30],
    ['Paneer', '100 g', 265, 18, 3.5, 20],
    ['Butter Chicken', '1 bowl (200g)', 440, 30, 12, 30],
    ['Chicken Curry', '1 bowl (200g)', 300, 28, 8, 17],
    ['Tandoori Chicken', '1 leg + thigh', 260, 32, 4, 12],
    ['Fish Curry', '1 bowl (200g)', 260, 24, 8, 14],
    ['Egg Curry', '2 eggs with gravy', 280, 14, 10, 20],
    ['Aloo Gobi', '1 bowl (150g)', 170, 4, 20, 9],
    ['Bhindi Masala', '1 bowl (150g)', 160, 3, 14, 11],
    ['Mixed Veg Sabzi', '1 bowl (150g)', 150, 4, 16, 8],
    ['Baingan Bharta', '1 bowl (150g)', 150, 3, 14, 9],
    ['Curd / Dahi', '1 cup (200g)', 120, 7, 9, 6],
    ['Raita', '1 bowl (150g)', 90, 4, 8, 4],
    ['Idli', '1 piece', 40, 1.5, 8, 0.2],
    ['Dosa (plain)', '1 piece', 170, 4, 28, 5],
    ['Masala Dosa', '1 piece', 380, 7, 52, 16],
    ['Uttapam', '1 piece', 220, 6, 34, 6],
    ['Medu Vada', '1 piece', 135, 4, 13, 8],
    ['Upma', '1 bowl (200g)', 250, 6, 38, 8],
    ['Poha', '1 plate (200g)', 270, 5, 45, 8],
    ['Khichdi', '1 bowl (250g)', 300, 11, 48, 7],
    ['Samosa', '1 piece', 260, 4, 30, 14],
    ['Pakora', '5 pieces', 250, 5, 22, 16],
    ['Pav Bhaji', '1 plate (2 pav)', 450, 11, 60, 18],
    ['Vada Pav', '1 piece', 290, 6, 40, 12],
    ['Dhokla', '2 pieces', 160, 6, 22, 5],
    ['Pani Puri', '6 pieces', 210, 4, 32, 7],
    ['Masala Chai (with sugar)', '1 cup', 110, 3, 15, 4],
    ['Filter Coffee', '1 cup', 100, 3, 13, 4],
    ['Lassi (sweet)', '1 glass (250ml)', 250, 8, 38, 7],
    ['Buttermilk / Chaas', '1 glass', 45, 3, 4, 2],
    ['Gulab Jamun', '1 piece', 150, 2, 25, 5],
    ['Rasgulla', '1 piece', 120, 2, 25, 1.5],
    ['Kheer', '1 bowl (150g)', 230, 6, 34, 8],
    ['Ghee', '1 tsp (5g)', 45, 0, 0, 5],
  ],
  'Breakfast': [
    ['Egg (boiled)', '1 large', 78, 6, 0.6, 5],
    ['Egg (fried)', '1 large', 90, 6, 0.4, 7],
    ['Omelette (2 eggs)', '1 omelette', 190, 13, 2, 14],
    ['Oats (cooked with water)', '1 cup', 160, 6, 27, 3],
    ['Oats with milk', '1 bowl', 260, 11, 38, 7],
    ['Cornflakes with milk', '1 bowl', 220, 7, 40, 3],
    ['Muesli', '1/2 cup (55g)', 210, 6, 36, 5],
    ['White Bread', '1 slice', 75, 2.5, 14, 1],
    ['Brown / Whole-wheat Bread', '1 slice', 80, 4, 14, 1],
    ['Toast with Butter', '1 slice', 110, 2.5, 14, 5],
    ['Peanut Butter', '1 tbsp (16g)', 95, 4, 3, 8],
    ['Pancakes', '2 medium', 350, 9, 45, 14],
    ['Greek Yogurt (plain)', '170 g', 100, 17, 6, 0.7],
    ['Avocado Toast', '1 slice', 240, 6, 22, 15],
  ],
  'Fruit': [
    ['Apple', '1 medium', 95, 0.5, 25, 0.3],
    ['Banana', '1 medium', 105, 1.3, 27, 0.4],
    ['Orange', '1 medium', 62, 1.2, 15, 0.2],
    ['Mango', '1 cup sliced', 100, 1.4, 25, 0.6],
    ['Grapes', '1 cup', 104, 1, 27, 0.2],
    ['Papaya', '1 cup', 62, 0.7, 16, 0.4],
    ['Watermelon', '1 cup', 46, 0.9, 11, 0.2],
    ['Strawberries', '1 cup', 50, 1, 12, 0.5],
    ['Pomegranate', '1/2 cup seeds', 72, 1.5, 16, 1],
    ['Guava', '1 medium', 37, 1.4, 8, 0.5],
    ['Dates', '3 pieces', 200, 1.5, 54, 0.2],
  ],
  'Protein': [
    ['Chicken Breast (grilled)', '100 g', 165, 31, 0, 3.6],
    ['Chicken Thigh (cooked)', '100 g', 210, 26, 0, 11],
    ['Salmon (cooked)', '100 g', 208, 22, 0, 13],
    ['Tuna (canned in water)', '100 g', 116, 26, 0, 1],
    ['Tofu (firm)', '100 g', 144, 17, 3, 9],
    ['Lentils (cooked)', '1 cup', 230, 18, 40, 0.8],
    ['Chickpeas (cooked)', '1 cup', 270, 15, 45, 4],
    ['Whey Protein', '1 scoop (30g)', 120, 24, 3, 1.5],
    ['Mutton Curry', '1 bowl (200g)', 400, 30, 8, 28],
  ],
  'Dairy & Drinks': [
    ['Milk (whole)', '1 cup (250ml)', 150, 8, 12, 8],
    ['Milk (toned)', '1 cup (250ml)', 120, 8, 12, 4.5],
    ['Milk (skim)', '1 cup (250ml)', 85, 8, 12, 0.2],
    ['Cheese Slice', '1 slice', 70, 4, 1, 5.5],
    ['Butter', '1 tbsp', 100, 0.1, 0, 11.5],
    ['Black Coffee', '1 cup', 2, 0.3, 0, 0],
    ['Cappuccino', '1 medium', 130, 7, 11, 6],
    ['Latte', '1 medium', 190, 10, 15, 9],
    ['Orange Juice', '1 glass (250ml)', 112, 2, 26, 0.5],
    ['Coca-Cola', '1 can (330ml)', 140, 0, 35, 0],
    ['Beer', '1 can (330ml)', 150, 1.6, 13, 0],
    ['Red Wine', '1 glass (150ml)', 125, 0, 4, 0],
    ['Coconut Water', '1 glass', 46, 1.7, 9, 0.5],
  ],
  'Meals & Fast Food': [
    ['Pizza (cheese)', '1 slice', 285, 12, 36, 10],
    ['Pizza (pepperoni)', '1 slice', 310, 13, 35, 13],
    ['Burger (beef)', '1 burger', 350, 17, 30, 17],
    ['Chicken Burger', '1 burger', 420, 22, 40, 19],
    ['French Fries', 'medium', 365, 4, 48, 17],
    ['Pasta (red sauce)', '1 plate (250g)', 400, 13, 70, 8],
    ['Pasta (white sauce)', '1 plate (250g)', 550, 15, 65, 25],
    ['Fried Rice', '1 plate (250g)', 420, 10, 60, 15],
    ['Hakka Noodles', '1 plate (250g)', 400, 9, 58, 14],
    ['Maggi Noodles', '1 pack', 310, 7, 44, 12],
    ['Sandwich (veg)', '1 sandwich', 250, 8, 35, 9],
    ['Chicken Sandwich', '1 sandwich', 350, 25, 35, 12],
    ['Caesar Salad', '1 bowl', 330, 8, 12, 28],
    ['Green Salad (no dressing)', '1 bowl', 35, 2, 7, 0.3],
    ['Sushi Roll', '6 pieces', 250, 9, 38, 7],
    ['Momos (steamed)', '6 pieces', 240, 10, 32, 8],
    ['Burrito', '1 burrito', 600, 25, 70, 22],
  ],
  'Snacks & Sweets': [
    ['Potato Chips', '1 small pack (28g)', 150, 2, 15, 10],
    ['Namkeen / Bhujia', '30 g', 160, 4, 14, 10],
    ['Biscuits (Marie)', '4 pieces', 120, 2, 20, 3],
    ['Digestive Biscuit', '2 pieces', 140, 2, 20, 6],
    ['Dark Chocolate', '20 g', 120, 1.5, 9, 9],
    ['Milk Chocolate', '1 bar (45g)', 235, 3, 26, 13],
    ['Ice Cream', '1 scoop (65g)', 140, 2.5, 16, 7],
    ['Cake', '1 slice', 350, 4, 50, 15],
    ['Cookie', '1 medium', 150, 2, 20, 7],
    ['Popcorn (butter)', '3 cups', 165, 3, 18, 10],
    ['Protein Bar', '1 bar', 210, 20, 22, 7],
    ['Makhana (roasted)', '1 cup (30g)', 110, 3, 20, 1.5],
  ],
};

export const FOODS: Food[] = Object.entries(groups).flatMap(([category, rows]) =>
  rows.map(([name, serving, calories, protein, carbs, fat]) => ({
    name,
    serving,
    calories,
    protein,
    carbs,
    fat,
    category,
  })),
);

export function searchFoods(query: string, limit = 40, extra: Food[] = []): Food[] {
  const pool = [...extra, ...FOODS];
  const q = query.trim().toLowerCase();
  if (!q) return pool.slice(0, limit);
  const words = q.split(/\s+/);
  const scored: { food: Food; score: number }[] = [];
  for (const food of pool) {
    const name = food.name.toLowerCase();
    if (!words.every((w) => name.includes(w) || food.category.toLowerCase().includes(w))) continue;
    const score = name.startsWith(q) ? 0 : name.includes(q) ? 1 : 2;
    scored.push({ food, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.food.name.localeCompare(b.food.name))
    .slice(0, limit)
    .map((s) => s.food);
}

export const findFood = (name: string) => FOODS.find((f) => f.name === name);

const round1 = (n: number) => Math.round(n * 10) / 10;

/** A diary entry (without id/date/meal) for `servings` of a food. */
export function entryFromFood(
  food: Food,
  servings: number,
  portion?: string,
  source: NewEntry['source'] = 'database',
): NewEntry {
  return {
    name: food.name,
    portion: portion ?? (servings === 1 ? food.serving : `${servings} × ${food.serving}`),
    servings,
    unit: food.serving,
    calories: Math.round(food.calories * servings),
    protein: round1(food.protein * servings),
    carbs: round1(food.carbs * servings),
    fat: round1(food.fat * servings),
    source,
  };
}

/** A scanned product as a searchable food, per its usual serving (or 100 g). */
export function customFoodToFood(c: CustomFood): Food {
  const mine = c.barcode.startsWith('manual:');
  if (c.perServing) {
    return {
      name: c.brand ? `${c.name} (${c.brand})` : c.name,
      serving: c.servingLabel || '1 serving',
      ...c.perServing,
      ...(c.ingredients ? { ingredients: c.ingredients } : {}),
      category: 'My foods',
    };
  }
  const g = c.servingG ?? 100;
  const f = g / 100;
  return {
    name: c.brand ? `${c.name} (${c.brand})` : c.name,
    serving: `${g} g`,
    calories: Math.round(c.per100.calories * f),
    protein: round1(c.per100.protein * f),
    carbs: round1(c.per100.carbs * f),
    fat: round1(c.per100.fat * f),
    ...(c.per100.sugar != null ? { sugar: round1(c.per100.sugar * f) } : {}),
    ...(c.per100.fiber != null ? { fiber: round1(c.per100.fiber * f) } : {}),
    category: mine ? 'My foods' : 'Scanned',
  };
}
