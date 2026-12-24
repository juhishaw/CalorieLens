import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CalorieRing, MacroBar } from '../components/CalorieRing';
import { EntryEditor } from '../components/EntryEditor';
import { EntryRow } from '../components/EntryRow';
import { Card } from '../components/ui';
import { ProteinHelper } from '../components/ProteinHelper';
import { SleepCard } from '../components/SleepCard';
import { WelcomeCard } from '../components/WelcomeCard';
import { WorkoutCard } from '../components/WorkoutCard';
import { formatDayLabel, shiftDay, toDayKey } from '../lib/dates';
import { useStore } from '../lib/store';
import { centered, useTheme } from '../lib/theme';
import { MEALS, type Entry } from '../lib/types';

export default function DiaryScreen() {
  const t = useTheme();
  const { ready, entries, workouts, settings, selectedDate, setSelectedDate } = useStore();
  const [editing, setEditing] = useState<Entry | null>(null);

  const dayEntries = useMemo(
    () => entries.filter((e) => e.date === selectedDate).sort((a, b) => a.createdAt - b.createdAt),
    [entries, selectedDate],
  );
  const totals = useMemo(
    () =>
      dayEntries.reduce(
        (acc, e) => ({
          calories: acc.calories + e.calories,
          protein: acc.protein + e.protein,
          carbs: acc.carbs + e.carbs,
          fat: acc.fat + e.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 },
      ),
    [dayEntries],
  );
  const macroTotal = totals.protein + totals.carbs + totals.fat;
  const dayWorkouts = useMemo(
    () => workouts.filter((w) => w.date === selectedDate).sort((a, b) => a.createdAt - b.createdAt),
    [workouts, selectedDate],
  );
  const burned = dayWorkouts.reduce((s, w) => s + w.activeKcal, 0);
  const goal = settings.dailyGoal + (settings.eatBackExercise ? burned : 0);

  if (!ready) {
    return (
      <View style={[styles.flexCenter, { backgroundColor: t.bg }]}>
        <ActivityIndicator color={t.accent} />
      </View>
    );
  }

  const isToday = selectedDate === toDayKey();

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.content}>
      <View style={styles.dateRow}>
        <Pressable
          hitSlop={12}
          accessibilityLabel="Previous day"
          onPress={() => setSelectedDate(shiftDay(selectedDate, -1))}
        >
          <Ionicons name="chevron-back" size={24} color={t.text} />
        </Pressable>
        <Pressable onPress={() => setSelectedDate(toDayKey())} disabled={isToday}>
          <Text style={[styles.dateLabel, { color: t.text }]}>{formatDayLabel(selectedDate)}</Text>
          {!isToday ? <Text style={{ color: t.accent, fontSize: 12, textAlign: 'center' }}>Back to today</Text> : null}
        </Pressable>
        <Pressable hitSlop={12} accessibilityLabel="Next day" onPress={() => setSelectedDate(shiftDay(selectedDate, 1))}>
          <Ionicons name="chevron-forward" size={24} color={t.text} />
        </Pressable>
      </View>

      <WelcomeCard />

      <Card style={{ alignItems: 'center', gap: 16 }}>
        <CalorieRing eaten={totals.calories} goal={goal} />
        <View style={styles.statsRow}>
          <Stat label={settings.eatBackExercise && burned ? 'Goal + exercise' : 'Goal'} value={goal} />
          <Stat label="Eaten" value={Math.round(totals.calories)} />
          {burned > 0 && <Stat label="Burned" value={burned} />}
          {burned > 0 && <Stat label="Net" value={Math.round(totals.calories - burned)} />}
        </View>
        <View style={styles.macroRow}>
          <MacroBar label="Protein" grams={totals.protein} total={macroTotal} target={settings.proteinTarget} color={t.protein} />
          <MacroBar label="Carbs" grams={totals.carbs} total={macroTotal} target={settings.carbsTarget} color={t.carbs} />
          <MacroBar label="Fat" grams={totals.fat} total={macroTotal} target={settings.fatTarget} color={t.fat} />
        </View>
      </Card>

      <ProteinHelper date={selectedDate} eatenProtein={totals.protein} kcalLeft={goal - totals.calories} />

      <WorkoutCard workouts={dayWorkouts} date={selectedDate} />

      <SleepCard date={selectedDate} />

      {MEALS.map((meal) => {
        const items = dayEntries.filter((e) => e.meal === meal.key);
        const kcal = items.reduce((s, e) => s + e.calories, 0);
        return (
          <Card key={meal.key} style={{ paddingVertical: 12 }}>
            <View style={styles.mealHeader}>
              <Text style={[styles.mealTitle, { color: t.text }]}>{meal.label}</Text>
              <Text style={{ color: t.muted, fontWeight: '600' }}>{Math.round(kcal)} kcal</Text>
            </View>
            {items.map((e) => (
              <EntryRow key={e.id} entry={e} onEdit={setEditing} />
            ))}
            <Pressable
              onPress={() => router.navigate({ pathname: '/add', params: { meal: meal.key } })}
              style={[styles.addRow, { borderTopColor: t.border }]}
            >
              <Ionicons name="add" size={18} color={t.accent} />
              <Text style={{ color: t.accent, fontWeight: '700' }}>Add to {meal.label.toLowerCase()}</Text>
            </Pressable>
          </Card>
        );
      })}
      <EntryEditor entry={editing} onClose={() => setEditing(null)} />
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ color: t.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flexCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { ...centered, padding: 16, gap: 14, paddingBottom: 40 },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  dateLabel: { fontSize: 18, fontWeight: '800', textAlign: 'center' },
  statsRow: { flexDirection: 'row', alignSelf: 'stretch' },
  macroRow: { flexDirection: 'row', gap: 14, alignSelf: 'stretch' },
  mealHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8 },
  mealTitle: { fontSize: 17, fontWeight: '800' },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
