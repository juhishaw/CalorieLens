import type { CustomFood } from './types';

const FIELDS = 'product_name,product_name_en,brands,nutriments,serving_quantity';

interface OffProduct {
  product_name?: string;
  product_name_en?: string;
  brands?: string;
  serving_quantity?: number | string;
  nutriments?: Record<string, number | string | undefined>;
}

export const isBarcode = (s: string) => /^\d{8,14}$/.test(s.trim());

const round1 = (n: number) => Math.round(n * 10) / 10;

const num = (v: unknown) => {
  const n = typeof v === 'string' ? parseFloat(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : undefined;
};

/**
 * Look up a packaged product on Open Food Facts (free, open database).
 * Returns null when the product is unknown or has no calorie data per 100 g.
 */
export async function lookupBarcode(code: string): Promise<CustomFood | null> {
  const barcode = code.trim();
  if (!isBarcode(barcode)) return null;
  const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=${FIELDS}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Open Food Facts returned ${res.status}`);
  const json = (await res.json()) as { status?: number; product?: OffProduct };
  const p = json.product;
  if (json.status !== 1 || !p) return null;

  const n = p.nutriments ?? {};
  const kcal = num(n['energy-kcal_100g']) ?? (num(n['energy_100g']) !== undefined ? num(n['energy_100g'])! / 4.184 : undefined);
  if (kcal === undefined) return null;

  const name = (p.product_name || p.product_name_en || '').trim();
  const brand = p.brands?.split(',')[0]?.trim() || undefined;
  return {
    barcode,
    name: name || 'Unnamed product',
    brand,
    per100: {
      calories: Math.round(kcal),
      protein: round1(num(n['proteins_100g']) ?? 0),
      carbs: round1(num(n['carbohydrates_100g']) ?? 0),
      fat: round1(num(n['fat_100g']) ?? 0),
    },
    servingG: num(p.serving_quantity),
    source: 'openfoodfacts',
    createdAt: Date.now(),
  };
}
