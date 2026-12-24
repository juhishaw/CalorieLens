import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { customFoodToFood, searchFoods, type Food } from '../../lib/foods';
import { recentFoods, useStore } from '../../lib/store';
import { useTheme } from '../../lib/theme';
import type { NewEntry } from '../../lib/types';
import { Button, Card, Field, MacroLine } from '../ui';

interface Choice {
  name: string;
  serving: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  sugar?: number;
  fiber?: number;
  ingredients?: string;
  source: NewEntry['source'];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function SearchAdd({ onAdd, onCreate }: { onAdd: (items: NewEntry[]) => void; onCreate: (name: string) => void }) {
  const t = useTheme();
  const { entries, customFoods } = useStore();
  const scanned = useMemo(() => customFoods.map(customFoodToFood), [customFoods]);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Choice | null>(null);
  const [servings, setServings] = useState(1);

  const results = useMemo(() => searchFoods(query, 40, scanned), [query, scanned]);
  const recents = useMemo(() => (query ? [] : recentFoods(entries)), [entries, query]);

  const choose = (p: Choice) => {
    setPicked(p);
    setServings(1);
  };

  if (picked) {
    const kcal = Math.round(picked.calories * servings);
    return (
      <Card style={{ gap: 14 }}>
        <View style={styles.pickedHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.pickedName, { color: t.text }]}>{picked.name}</Text>
            <Text style={{ color: t.muted }}>{picked.serving} per serving</Text>
          </View>
          <Pressable hitSlop={10} onPress={() => setPicked(null)} accessibilityLabel="Change food">
            <Ionicons name="close-circle" size={26} color={t.muted} />
          </Pressable>
        </View>

        <View style={styles.stepper}>
          <StepButton icon="remove" onPress={() => setServings((s) => Math.max(0.5, s - 0.5))} />
          <View style={{ alignItems: 'center', minWidth: 90 }}>
            <Text style={[styles.servings, { color: t.text }]}>{servings}</Text>
            <Text style={{ color: t.muted, fontSize: 12 }}>serving{servings === 1 ? '' : 's'}</Text>
          </View>
          <StepButton icon="add" onPress={() => setServings((s) => s + 0.5)} />
        </View>

        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={[styles.kcal, { color: t.accent }]}>{kcal} kcal</Text>
          <MacroLine
            protein={picked.protein * servings}
            carbs={picked.carbs * servings}
            fat={picked.fat * servings}
          />
        </View>

        <Button
          title="Add to diary"
          onPress={() =>
            onAdd([
              {
                name: picked.name,
                portion: servings === 1 ? picked.serving : `${servings} × ${picked.serving}`,
                servings,
                unit: picked.serving,
                calories: kcal,
                protein: round1(picked.protein * servings),
                carbs: round1(picked.carbs * servings),
                fat: round1(picked.fat * servings),
                ...(picked.sugar != null ? { sugar: round1(picked.sugar * servings) } : {}),
                ...(picked.fiber != null ? { fiber: round1(picked.fiber * servings) } : {}),
                ...(picked.ingredients ? { ingredients: picked.ingredients } : {}),
                source: picked.source,
              },
            ])
          }
        />
      </Card>
    );
  }

  return (
    <View style={{ gap: 12 }}>
      <Field
        placeholder="Search foods (e.g. roti, dal, banana)"
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />

      {recents.length > 0 && (
        <Card style={styles.list}>
          <Text style={[styles.sectionTitle, { color: t.muted }]}>RECENT</Text>
          {recents.map((e) => (
            <Row
              key={`r-${e.id}`}
              title={e.name}
              subtitle={e.portion ?? ''}
              kcal={e.calories}
              onPress={() =>
                choose({
                  name: e.name,
                  serving: e.portion ?? '1 serving',
                  calories: e.calories,
                  protein: e.protein,
                  carbs: e.carbs,
                  fat: e.fat,
                  source: e.source,
                })
              }
            />
          ))}
        </Card>
      )}

      <Card style={styles.list}>
        <Text style={[styles.sectionTitle, { color: t.muted }]}>{query ? 'RESULTS' : 'ALL FOODS'}</Text>
        {results.length === 0 ? (
          <View style={{ gap: 10, paddingVertical: 12 }}>
            <Text style={{ color: t.muted }}>
              No match for “{query.trim()}”. Add it once and it&apos;s saved to your foods.
            </Text>
            <Button
              title={`Add “${query.trim()}” as a new food`}
              onPress={() => onCreate(query.trim())}
              icon={<Ionicons name="add" size={18} color="#fff" />}
            />
          </View>
        ) : (
          results.map((f: Food) => (
            <Row
              key={`${f.category}-${f.name}`}
              title={f.name}
              subtitle={`${f.serving} · ${f.category}`}
              kcal={f.calories}
              onPress={() => choose({ ...f, source: 'database' })}
            />
          ))
        )}
      </Card>
      {results.length > 0 ? (
        <Pressable onPress={() => onCreate(query.trim())} style={styles.createLink} accessibilityRole="button">
          <Ionicons name="create-outline" size={16} color={t.accent} />
          <Text style={{ color: t.accent, fontWeight: '700' }}>Not in the list? Add your own food</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Row({ title, subtitle, kcal, onPress }: { title: string; subtitle: string; kcal: number; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderTopColor: t.border, opacity: pressed ? 0.6 : 1 }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }}>{title}</Text>
        {subtitle ? <Text style={{ color: t.muted, fontSize: 12 }}>{subtitle}</Text> : null}
      </View>
      <Text style={{ color: t.text, fontWeight: '700' }}>{Math.round(kcal)}</Text>
      <Text style={{ color: t.muted, fontSize: 12 }}>kcal</Text>
    </Pressable>
  );
}

function StepButton({ icon, onPress }: { icon: 'add' | 'remove'; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={icon === 'add' ? 'More servings' : 'Fewer servings'}
      style={[styles.stepBtn, { backgroundColor: t.accentSoft }]}
    >
      <Ionicons name={icon} size={22} color={t.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { paddingVertical: 6 },
  createLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8 },
  sectionTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, paddingVertical: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pickedHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  pickedName: { fontSize: 20, fontWeight: '800' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  stepBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  servings: { fontSize: 30, fontWeight: '800' },
  kcal: { fontSize: 26, fontWeight: '800' },
});
