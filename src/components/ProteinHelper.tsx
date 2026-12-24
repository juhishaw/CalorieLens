import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { entryFromFood, findFood } from '../lib/foods';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';
import { Card } from './ui';

/** High-protein options from the food list, with the amount to suggest. */
const IDEAS: { name: string; servings: number; portion?: string }[] = [
  { name: 'Whey Protein (ON Gold Standard, Double Rich Chocolate)', servings: 1 },
  { name: 'Milky Mist Greek Yogurt (plain)', servings: 2.5, portion: '150 g' },
  { name: 'Paneer', servings: 1 },
  { name: 'Egg (boiled)', servings: 2, portion: '2 eggs' },
  { name: 'Chicken Breast (grilled)', servings: 1 },
  { name: 'Chicken Salami Spicy (Carnivore)', servings: 3, portion: '3 slices (~60g)' },
  { name: 'Tofu (firm)', servings: 1 },
];

/**
 * Shown on the diary when the day is short of its protein target: what's left, and the
 * most protein-per-calorie options that still fit the remaining calories, one tap to add.
 */
export function ProteinHelper({
  date,
  eatenProtein,
  kcalLeft,
}: {
  date: string;
  eatenProtein: number;
  kcalLeft: number;
}) {
  const t = useTheme();
  const { settings, addEntries } = useStore();
  const target = settings.proteinTarget;
  if (!target) return null;
  const left = Math.round(target - eatenProtein);
  if (left < 5) return null;

  const options = IDEAS.flatMap((i) => {
    const food = findFood(i.name);
    return food ? [{ ...i, entry: entryFromFood(food, i.servings, i.portion) }] : [];
  })
    .map((o) => ({ ...o, ratio: o.entry.protein / Math.max(o.entry.calories, 1) }))
    // Prefer options that fit the calories left (small allowance), best protein per kcal first.
    .sort((a, b) => {
      const fa = a.entry.calories <= kcalLeft + 50 ? 0 : 1;
      const fb = b.entry.calories <= kcalLeft + 50 ? 0 : 1;
      return fa - fb || b.ratio - a.ratio;
    })
    .slice(0, 3);

  return (
    <Card style={{ gap: 10 }}>
      <View style={styles.header}>
        <Ionicons name="barbell-outline" size={18} color={t.protein} />
        <Text style={[styles.title, { color: t.text }]}>
          {left} g protein to go
        </Text>
        <Text style={{ color: t.muted, fontSize: 12 }}>
          {Math.round(eatenProtein)} / {target} g
        </Text>
      </View>
      <Text style={{ color: t.muted, fontSize: 13 }}>
        {kcalLeft > 0 ? `${Math.round(kcalLeft)} kcal left today. ` : 'Calories are used up — pick lean options. '}
        Best protein per calorie:
      </Text>
      {options.map((o) => {
        const fits = o.entry.calories <= kcalLeft + 50;
        return (
          <View key={o.name} style={[styles.row, { borderTopColor: t.border }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: t.text, fontWeight: '600' }} numberOfLines={1}>
                {o.entry.name}
              </Text>
              <Text style={{ color: t.muted, fontSize: 12 }}>
                {o.entry.portion} · <Text style={{ color: t.text, fontWeight: '700' }}>+{o.entry.protein} g protein</Text> ·{' '}
                {o.entry.calories} kcal{fits ? '' : ' (over budget)'}
              </Text>
            </View>
            <Pressable
              onPress={() => addEntries([o.entry], 'snack', date)}
              accessibilityLabel={`Add ${o.entry.portion} ${o.entry.name}`}
              style={[styles.add, { backgroundColor: t.accentSoft }]}
            >
              <Ionicons name="add" size={16} color={t.accent} />
              <Text style={{ color: t.accent, fontWeight: '700' }}>Add</Text>
            </Pressable>
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 17, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  add: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10 },
});
