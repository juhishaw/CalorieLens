import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Segmented } from '../components/ui';
import { toDayKey } from '../lib/dates';
import { dayTargets, pickPlan, SLOT_ORDER, slotBudgets } from '../lib/planner';
import type { Diet, Recipe } from '../lib/recipes';
import { useStore } from '../lib/store';
import type { Goal } from '../lib/targets';
import { centered, useTheme } from '../lib/theme';
import { MEALS, type Meal } from '../lib/types';

const GOALS: { key: Goal; label: string }[] = [
  { key: 'lose', label: 'Lose' },
  { key: 'maintain', label: 'Maintain' },
  { key: 'recomp', label: 'Recomp' },
  { key: 'gain', label: 'Gain' },
];
const DIETS: { key: Diet; label: string }[] = [
  { key: 'veg', label: 'Veg' },
  { key: 'egg', label: 'Egg' },
  { key: 'nonveg', label: 'Non-veg' },
];
const mealLabel = (m: Meal) => MEALS.find((x) => x.key === m)!.label;

export default function PlanScreen() {
  const { activeProfileId, ready } = useStore();
  // Wait for saved data so the goal/diet defaults come from the person, then start fresh per person.
  if (!ready) return null;
  return <PlanForPerson key={activeProfileId} />;
}

function PlanForPerson() {
  const t = useTheme();
  const { entries, settings, updateSettings, profiles, activeProfileId } = useStore();
  const person = profiles.find((p) => p.id === activeProfileId)?.name ?? '';
  const [goal, setGoal] = useState<Goal>(settings.goal ?? 'maintain');
  const [mode, setMode] = useState<'rest' | 'full'>('rest');
  const [offset, setOffset] = useState<Record<Meal, number>>({ breakfast: 0, lunch: 0, snack: 0, dinner: 0 });
  const diet: Diet = settings.diet ?? 'veg';
  const today = toDayKey();

  const target = dayTargets(settings, goal);
  const todays = entries.filter((e) => e.date === today);
  const eaten = {
    calories: todays.reduce((s, e) => s + e.calories, 0),
    protein: todays.reduce((s, e) => s + e.protein, 0),
  };
  const loggedMeals = new Set(todays.map((e) => e.meal));
  const slots = mode === 'full' ? SLOT_ORDER : SLOT_ORDER.filter((m) => !loggedMeals.has(m));
  const kcalLeft = mode === 'full' ? target.calories : target.calories - eaten.calories;
  const proteinLeft = mode === 'full' ? target.protein : target.protein - eaten.protein;
  const budgets = slotBudgets(kcalLeft, slots);

  const picks = pickPlan(slots, budgets, goal, diet, offset);

  const planKcal = picks.reduce((s, p) => s + (p.recipe?.calories ?? 0), 0);
  const planProtein = picks.reduce((s, p) => s + (p.recipe?.protein ?? 0), 0);

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.content}>
      <Card style={{ gap: 12 }}>
        <Text style={[styles.title, { color: t.text }]}>Meal ideas for {person}</Text>
        <Text style={[styles.label, { color: t.muted }]}>Goal</Text>
        <Segmented options={GOALS} value={goal} onChange={setGoal} />
        <Text style={[styles.label, { color: t.muted }]}>Food preference</Text>
        <Segmented options={DIETS} value={diet} onChange={(d) => updateSettings({ diet: d })} />
        <Segmented
          options={[
            { key: 'rest', label: 'Rest of today' },
            { key: 'full', label: 'Full day' },
          ]}
          value={mode}
          onChange={setMode}
        />
        <View style={[styles.summary, { backgroundColor: t.bg, borderColor: t.border }]}>
          <Text style={{ color: t.text, fontWeight: '700' }}>
            {goal === settings.goal ? 'Target' : `${GOALS.find((g) => g.key === goal)!.label} target`}:{' '}
            {target.calories.toLocaleString()} kcal · {target.protein} g protein
          </Text>
          {mode === 'rest' && (
            <Text style={{ color: t.muted, fontSize: 13 }}>
              Eaten today {Math.round(eaten.calories).toLocaleString()} kcal · {Math.round(eaten.protein)} g → left{' '}
              {Math.max(0, Math.round(kcalLeft)).toLocaleString()} kcal · {Math.max(0, Math.round(proteinLeft))} g protein
            </Text>
          )}
          {picks.length > 0 && (
            <Text style={{ color: t.muted, fontSize: 13 }}>
              This plan: {planKcal.toLocaleString()} kcal · {Math.round(planProtein)} g protein
            </Text>
          )}
        </View>
      </Card>

      {slots.length === 0 ? (
        <Card>
          <Text style={{ color: t.text, fontWeight: '700' }}>All of today&apos;s meals are logged.</Text>
          <Text style={{ color: t.muted, marginTop: 4 }}>
            Switch to “Full day” to plan tomorrow{proteinLeft > 10 ? `, or add a high-protein snack (${Math.round(proteinLeft)} g protein to go).` : '.'}
          </Text>
        </Card>
      ) : (
        picks.map(({ slot, recipe, options }) => (
          <SuggestionCard
            key={slot}
            slot={slot}
            budget={budgets[slot]}
            recipe={recipe}
            canSwap={options > 1}
            onSwap={() => setOffset((o) => ({ ...o, [slot]: o[slot] + 1 }))}
          />
        ))
      )}

      <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center', paddingHorizontal: 12 }}>
        Calories and macros are per-serving estimates; brands are suggestions — any equivalent works.
      </Text>
    </ScrollView>
  );
}

function SuggestionCard({
  slot,
  budget,
  recipe,
  canSwap,
  onSwap,
}: {
  slot: Meal;
  budget: number;
  recipe?: Recipe;
  canSwap: boolean;
  onSwap: () => void;
}) {
  const t = useTheme();
  const { addEntries } = useStore();
  const [open, setOpen] = useState(false);
  const [logged, setLogged] = useState(false);

  return (
    <Card style={{ gap: 10 }}>
      <View style={styles.rowBetween}>
        <Text style={[styles.slot, { color: t.muted }]}>{mealLabel(slot).toUpperCase()}</Text>
        <Text style={{ color: t.muted, fontSize: 12 }}>budget ~{budget} kcal</Text>
      </View>
      {!recipe ? (
        <Text style={{ color: t.muted }}>No matching ideas for this preference yet.</Text>
      ) : (
        <>
          <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.recipe, { color: t.text }]}>{recipe.name}</Text>
              <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={t.muted} />
            </View>
            <Text style={{ color: t.muted, fontSize: 13, marginTop: 2 }}>{recipe.serving}</Text>
            <View style={styles.stats}>
              <Text style={{ color: t.accent, fontWeight: '800' }}>{recipe.calories} kcal</Text>
              <Text style={{ color: t.protein, fontWeight: '700' }}>{recipe.protein} g protein</Text>
              <Text style={{ color: t.muted }}>C {recipe.carbs} · F {recipe.fat}</Text>
              <Text style={{ color: t.muted }}>⏱ {recipe.minutes} min</Text>
            </View>
            {recipe.tags.length > 0 && (
              <View style={styles.tags}>
                {recipe.tags.map((tag) => (
                  <Text key={tag} style={[styles.tag, { color: t.accent, backgroundColor: t.accentSoft }]}>
                    {tag.replace('-', ' ')}
                  </Text>
                ))}
              </View>
            )}
          </Pressable>

          {open && (
            <View style={{ gap: 8 }}>
              <Text style={[styles.sub, { color: t.text }]}>Ingredients</Text>
              {recipe.ingredients.map((i) => (
                <Text key={i} style={{ color: t.text, fontSize: 14 }}>
                  • {i}
                </Text>
              ))}
              <Text style={[styles.sub, { color: t.text }]}>How to make it</Text>
              {recipe.steps.map((step, i) => (
                <Text key={step} style={{ color: t.text, fontSize: 14 }}>
                  {i + 1}. {step}
                </Text>
              ))}
            </View>
          )}

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button
              title="Swap"
              variant="secondary"
              disabled={!canSwap}
              onPress={() => {
                setOpen(false);
                setLogged(false);
                onSwap();
              }}
              style={{ flex: 1 }}
              icon={<Ionicons name="shuffle" size={16} color={t.accent} />}
            />
            <Button
              title={logged ? 'Logged ✓' : 'Log it'}
              disabled={logged}
              onPress={() => {
                addEntries(
                  [
                    {
                      name: recipe.name,
                      portion: recipe.serving,
                      servings: 1,
                      unit: recipe.serving,
                      calories: recipe.calories,
                      protein: recipe.protein,
                      carbs: recipe.carbs,
                      fat: recipe.fat,
                      source: 'database',
                    },
                  ],
                  slot,
                  toDayKey(),
                );
                setLogged(true);
              }}
              style={{ flex: 1 }}
            />
          </View>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { ...centered, padding: 16, gap: 12, paddingBottom: 40 },
  title: { fontSize: 18, fontWeight: '800' },
  label: { fontSize: 13, fontWeight: '600' },
  summary: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  slot: { fontSize: 12, fontWeight: '800', letterSpacing: 0.8 },
  recipe: { flex: 1, fontSize: 17, fontWeight: '800' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  tag: { fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  sub: { fontSize: 15, fontWeight: '800', marginTop: 4 },
});
