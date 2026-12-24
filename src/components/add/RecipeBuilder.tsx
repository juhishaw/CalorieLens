import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { describe, kcalOf, recipeTotal, rounded, scale, type Ingredient, type Nutrition } from '../../lib/composition';
import { useStore } from '../../lib/store';
import { useTheme } from '../../lib/theme';
import type { NewEntry } from '../../lib/types';
import { Button, Field } from '../ui';

const nowMs = () => Date.now();
const toNumber = (s: string) => {
  const n = parseFloat(s.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

interface Row {
  key: number;
  name: string;
  grams: string;
  calories: string;
  protein: string;
  carbs: string;
  sugar: string;
  fat: string;
  fiber: string;
}

const emptyRow = (key: number): Row => ({
  key,
  name: '',
  grams: '',
  calories: '',
  protein: '',
  carbs: '',
  sugar: '',
  fat: '',
  fiber: '',
});

const toIngredient = (r: Row): Ingredient => ({
  name: r.name,
  grams: toNumber(r.grams),
  per100: {
    calories: toNumber(r.calories) || undefined,
    protein: toNumber(r.protein),
    carbs: toNumber(r.carbs),
    sugar: toNumber(r.sugar),
    fat: toNumber(r.fat),
    fiber: toNumber(r.fiber),
  },
});

/**
 * Build a food from its ingredients: each ingredient's label values per 100 g plus the grams used.
 * Totals are summed, split into servings, and energy is derived from macros when a label has none.
 */
export function RecipeBuilder({ name, onAdd }: { name: string; onAdd: (items: NewEntry[]) => void }) {
  const t = useTheme();
  const { saveCustomFood } = useStore();
  const [rows, setRows] = useState<Row[]>([emptyRow(0)]);
  const [makes, setMakes] = useState('1');
  const [ate, setAte] = useState('1');
  const [save, setSave] = useState(true);

  const ingredients = rows.map(toIngredient);
  const total = recipeTotal(ingredients);
  const makesN = toNumber(makes) || 1;
  const ateN = toNumber(ate) || 0;
  const perServing = rounded(scale(total, 1 / makesN));
  const mine = rounded(scale(total, ateN / makesN));
  const valid = name.trim().length > 0 && mine.calories > 0;

  const update = (key: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const submit = () => {
    const n = name.trim();
    const list = describe(ingredients);
    const servingLabel = makesN === 1 ? 'whole recipe' : `1 of ${makesN} servings`;
    if (save) {
      saveCustomFood({
        barcode: `manual:${n.toLowerCase()}`,
        name: n,
        source: 'manual',
        createdAt: nowMs(),
        per100: { calories: 0, protein: 0, carbs: 0, fat: 0 },
        perServing,
        servingLabel,
        ingredients: list,
      });
    }
    onAdd([
      {
        name: n,
        portion: ateN === 1 ? servingLabel : `${ateN} × ${servingLabel}`,
        servings: ateN,
        unit: servingLabel,
        ...mine,
        ingredients: list || undefined,
        source: 'manual',
      },
    ]);
  };

  return (
    <View style={{ gap: 14 }}>
      <Text style={{ color: t.muted, fontSize: 13, lineHeight: 18 }}>
        For each ingredient, enter the grams you used and its label values <Text style={{ fontWeight: '700' }}>per 100 g</Text>.
        Leave energy empty and it&apos;s worked out from protein, carbs and fat.
      </Text>

      {rows.map((r, i) => {
        const ing = ingredients[i];
        const kcal = ing.grams > 0 ? Math.round((kcalOf(ing.per100) * ing.grams) / 100) : 0;
        return (
          <View key={r.key} style={[styles.ingredient, { borderColor: t.border, backgroundColor: t.bg }]}>
            <View style={styles.headRow}>
              <Text style={{ color: t.text, fontWeight: '700', flex: 1 }}>Ingredient {i + 1}</Text>
              {kcal > 0 ? <Text style={{ color: t.accent, fontWeight: '700' }}>{kcal} kcal</Text> : null}
              {rows.length > 1 ? (
                <Pressable
                  hitSlop={10}
                  accessibilityLabel={`Remove ingredient ${i + 1}`}
                  onPress={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                >
                  <Ionicons name="trash-outline" size={18} color={t.danger} />
                </Pressable>
              ) : null}
            </View>
            <View style={styles.row}>
              <Field placeholder="e.g. Rolled oats" value={r.name} onChangeText={(v) => update(r.key, { name: v })} style={{ flex: 2 }} />
              <Field
                placeholder="grams"
                keyboardType="decimal-pad"
                value={r.grams}
                onChangeText={(v) => update(r.key, { grams: v })}
                style={{ flex: 1 }}
              />
            </View>
            <Text style={{ color: t.muted, fontSize: 12 }}>Per 100 g</Text>
            <View style={styles.row}>
              <Small label="Energy kcal" value={r.calories} onChange={(v) => update(r.key, { calories: v })} placeholder="auto" />
              <Small label="Protein" value={r.protein} onChange={(v) => update(r.key, { protein: v })} />
              <Small label="Carbs" value={r.carbs} onChange={(v) => update(r.key, { carbs: v })} />
            </View>
            <View style={styles.row}>
              <Small label="of which sugar" value={r.sugar} onChange={(v) => update(r.key, { sugar: v })} />
              <Small label="Total fat" value={r.fat} onChange={(v) => update(r.key, { fat: v })} />
              <Small label="Fibre" value={r.fiber} onChange={(v) => update(r.key, { fiber: v })} />
            </View>
          </View>
        );
      })}

      <Pressable
        onPress={() => setRows((rs) => [...rs, emptyRow(Math.max(...rs.map((x) => x.key)) + 1)])}
        style={styles.addIngredient}
        accessibilityRole="button"
      >
        <Ionicons name="add-circle-outline" size={20} color={t.accent} />
        <Text style={{ color: t.accent, fontWeight: '700' }}>Add ingredient</Text>
      </Pressable>

      <View style={styles.row}>
        <Field label="Recipe makes (servings)" keyboardType="decimal-pad" value={makes} onChangeText={setMakes} style={{ flex: 1 }} />
        <Field label="I ate (servings)" keyboardType="decimal-pad" value={ate} onChangeText={setAte} style={{ flex: 1 }} />
      </View>

      {total.calories > 0 ? (
        <View style={[styles.table, { borderColor: t.border, backgroundColor: t.bg }]}>
          <TableRow cells={['', 'Whole recipe', 'Your portion']} bold />
          {(
            [
              ['Energy', 'calories', 'kcal'],
              ['Protein', 'protein', 'g'],
              ['Carbs', 'carbs', 'g'],
              ['  of which sugar', 'sugar', 'g'],
              ['Total fat', 'fat', 'g'],
              ['Fibre', 'fiber', 'g'],
            ] as [string, keyof Nutrition, string][]
          ).map(([label, k, u]) => (
            <TableRow key={k} cells={[label, `${rounded(total)[k]} ${u}`, `${mine[k]} ${u}`]} highlight={k === 'calories'} />
          ))}
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontWeight: '600' }}>Save to My foods</Text>
          <Text style={{ color: t.muted, fontSize: 12 }}>Saved per serving, with its ingredients.</Text>
        </View>
        <Switch value={save} onValueChange={setSave} trackColor={{ true: t.accent }} />
      </View>

      <Button title={name.trim() ? 'Add to diary' : 'Enter a food name above'} onPress={submit} disabled={!valid} />
    </View>
  );
}

function Small({ label, value, onChange, placeholder = '0' }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <Field
      label={label}
      placeholder={placeholder}
      keyboardType="decimal-pad"
      value={value}
      onChangeText={onChange}
      style={{ flex: 1 }}
    />
  );
}

function TableRow({ cells, bold, highlight }: { cells: string[]; bold?: boolean; highlight?: boolean }) {
  const t = useTheme();
  return (
    <View style={styles.tableRow}>
      {cells.map((c, i) => (
        <Text
          key={i}
          style={{
            flex: i === 0 ? 1.2 : 1,
            textAlign: i === 0 ? 'left' : 'right',
            color: highlight && i > 0 ? t.accent : i === 0 || bold ? t.muted : t.text,
            fontWeight: bold || highlight ? '700' : '500',
            fontSize: 13,
          }}
        >
          {c}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  ingredient: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, padding: 12, gap: 8 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  row: { flexDirection: 'row', gap: 8 },
  addIngredient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 6 },
  table: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, padding: 12, gap: 6 },
  tableRow: { flexDirection: 'row', gap: 8 },
});
