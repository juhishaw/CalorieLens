import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { useStore } from '../../lib/store';
import { useTheme } from '../../lib/theme';
import type { NewEntry } from '../../lib/types';
import { kcalOf } from '../../lib/composition';
import { searchFoods, type Food } from '../../lib/foods';
import { Button, Card, Field, MacroLine, Segmented } from '../ui';
import { RecipeBuilder } from './RecipeBuilder';

export const toNumber = (s: string) => {
  const n = parseFloat(s.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

type Mode = 'portion' | 'label' | 'recipe';

/**
 * Any food that isn't in the list: either the values for the portion eaten, or a pack label's
 * per-100 g values plus grams eaten. Saved foods show up in Search under "My foods".
 */
export function ManualAdd({ onAdd, initialName = '' }: { onAdd: (items: NewEntry[]) => void; initialName?: string }) {
  const t = useTheme();
  const { saveCustomFood } = useStore();
  const [mode, setMode] = useState<Mode>('portion');
  const [name, setName] = useState(initialName);
  const [portion, setPortion] = useState('');
  const [grams, setGrams] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [sugar, setSugar] = useState('');
  const [fiber, setFiber] = useState('');
  const [save, setSave] = useState(true);

  const g = toNumber(grams);
  const factor = mode === 'label' ? g / 100 : 1;
  // A label without energy: work it out from protein, carbs and fat.
  const kcal100 = kcalOf({
    calories: toNumber(calories),
    protein: toNumber(protein),
    carbs: toNumber(carbs),
    fat: toNumber(fat),
    sugar: 0,
    fiber: 0,
  });
  const totals = {
    // Typed energy wins; otherwise it comes from the macros (both modes).
    calories: Math.round(kcal100 * factor),
    protein: round1(toNumber(protein) * factor),
    carbs: round1(toNumber(carbs) * factor),
    fat: round1(toNumber(fat) * factor),
  };
  const extras =
    mode === 'label'
      ? {
          ...(sugar ? { sugar: round1(toNumber(sugar) * factor) } : {}),
          ...(fiber ? { fiber: round1(toNumber(fiber) * factor) } : {}),
        }
      : {};
  const valid = name.trim().length > 0 && totals.calories > 0;

  // Nothing known yet: offer close matches from the food list as a starting point.
  const similar = useMemo(() => {
    const q = name.trim();
    if (mode !== 'portion' || q.length < 3) return [];
    const seen = new Set<string>();
    const out: Food[] = [];
    for (const word of [q, ...q.split(/\s+/).filter((w) => w.length >= 3)]) {
      for (const f of searchFoods(word, 4)) {
        if (!seen.has(f.name)) {
          seen.add(f.name);
          out.push(f);
        }
      }
    }
    return out.slice(0, 5);
  }, [name, mode]);

  const applyFood = (f: Food) => {
    setCalories(String(f.calories));
    setProtein(String(f.protein));
    setCarbs(String(f.carbs));
    setFat(String(f.fat));
    if (!portion.trim()) setPortion(f.serving);
  };

  const submit = () => {
    const n = name.trim();
    if (save) {
      const base = {
        barcode: `manual:${n.toLowerCase()}`,
        name: n,
        source: 'manual' as const,
        createdAt: Date.now(),
      };
      if (mode === 'label') {
        saveCustomFood({
          ...base,
          per100: {
            calories: kcal100,
            protein: toNumber(protein),
            carbs: toNumber(carbs),
            fat: toNumber(fat),
            ...(sugar ? { sugar: toNumber(sugar) } : {}),
            ...(fiber ? { fiber: toNumber(fiber) } : {}),
          },
          servingG: g,
        });
      } else {
        saveCustomFood({
          ...base,
          per100: { calories: 0, protein: 0, carbs: 0, fat: 0 },
          perServing: totals,
          servingLabel: portion.trim() || '1 serving',
        });
      }
    }
    onAdd([
      {
        name: n,
        ...(mode === 'label'
          ? { portion: `${g} g` }
          : {
              portion: portion.trim() || undefined,
              servings: 1,
              unit: portion.trim() || '1 serving',
            }),
        ...totals,
        ...extras,
        source: 'manual',
      },
    ]);
  };

  return (
    <Card style={{ gap: 14 }}>
      <Field label="Food name *" placeholder="e.g. Homemade poha" value={name} onChangeText={setName} />
      <Segmented
        options={[
          { key: 'portion', label: 'My portion' },
          { key: 'label', label: 'Pack label' },
          { key: 'recipe', label: 'Ingredients' },
        ]}
        value={mode}
        onChange={setMode}
      />

      {mode === 'recipe' ? (
        <RecipeBuilder name={name} onAdd={onAdd} />
      ) : mode === 'portion' ? (
        <>
          <Field label="Portion" placeholder="e.g. 1 plate, 2 pieces" value={portion} onChangeText={setPortion} />
          <Field
            label="Calories (kcal)"
            placeholder={totals.calories > 0 && !calories ? `≈ ${totals.calories} from macros` : 'optional'}
            keyboardType="decimal-pad"
            value={calories}
            onChangeText={setCalories}
          />
          <Text style={{ color: t.muted, fontSize: 13 }}>
            Macros (optional, grams) — calories are worked out from these if you leave them empty
          </Text>
        </>
      ) : (
        <>
          <Text style={{ color: t.muted, fontSize: 13, lineHeight: 18 }}>
            Copy the <Text style={{ fontWeight: '700' }}>per 100 g</Text> column from the nutrition label, then enter
            how many grams you ate — the app does the maths.
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field
              label="kcal per 100 g"
              placeholder="0"
              keyboardType="decimal-pad"
              value={calories}
              onChangeText={setCalories}
              style={{ flex: 1 }}
            />
            <Field
              label="Grams eaten *"
              placeholder="e.g. 30"
              keyboardType="decimal-pad"
              value={grams}
              onChangeText={setGrams}
              style={{ flex: 1 }}
            />
          </View>
          <Text style={{ color: t.muted, fontSize: 13 }}>
            Per 100 g — leave kcal empty to work it out from protein, carbs and fat
          </Text>
        </>
      )}

      {mode !== 'recipe' ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Field
            label="Protein"
            placeholder="0"
            keyboardType="decimal-pad"
            value={protein}
            onChangeText={setProtein}
            style={{ flex: 1 }}
          />
          <Field
            label="Carbs"
            placeholder="0"
            keyboardType="decimal-pad"
            value={carbs}
            onChangeText={setCarbs}
            style={{ flex: 1 }}
          />
          <Field
            label="Total fat"
            placeholder="0"
            keyboardType="decimal-pad"
            value={fat}
            onChangeText={setFat}
            style={{ flex: 1 }}
          />
        </View>
      ) : null}
      {mode === 'label' ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Field
            label="of which sugar"
            placeholder="0"
            keyboardType="decimal-pad"
            value={sugar}
            onChangeText={setSugar}
            style={{ flex: 1 }}
          />
          <Field
            label="Fibre"
            placeholder="0"
            keyboardType="decimal-pad"
            value={fiber}
            onChangeText={setFiber}
            style={{ flex: 1 }}
          />
        </View>
      ) : null}

      {mode === 'label' && totals.calories > 0 ? (
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={{ color: t.accent, fontSize: 22, fontWeight: '800' }}>
            {totals.calories} kcal for {g} g
          </Text>
          <MacroLine protein={totals.protein} carbs={totals.carbs} fat={totals.fat} />
        </View>
      ) : null}

      {mode === 'portion' && totals.calories === 0 ? (
        <View style={{ gap: 4 }}>
          <Text style={{ color: t.text, fontWeight: '700' }}>Don&apos;t know the calories?</Text>
          <Text style={{ color: t.muted, fontSize: 12, lineHeight: 17 }}>
            {similar.length
              ? 'Tap a similar food to use its values as an estimate — you can still change them.'
              : 'Type the food name above to see similar foods, or use Pack label / Ingredients if you have the details.'}
          </Text>
          {similar.map((f) => (
            <Pressable
              key={f.name}
              onPress={() => applyFood(f)}
              style={({ pressed }) => [styles.suggestion, { borderTopColor: t.border, opacity: pressed ? 0.6 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel={`Use ${f.name} values`}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontWeight: '600' }}>{f.name}</Text>
                <Text style={{ color: t.muted, fontSize: 12 }}>{f.serving}</Text>
              </View>
              <Text style={{ color: t.accent, fontWeight: '700' }}>{f.calories} kcal</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {mode !== 'recipe' ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontWeight: '600' }}>Save to My foods</Text>
              <Text style={{ color: t.muted, fontSize: 12 }}>Find it in Search next time — no retyping.</Text>
            </View>
            <Switch value={save} onValueChange={setSave} trackColor={{ true: t.accent }} />
          </View>

          <Button title="Add to diary" onPress={submit} disabled={!valid} />
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
