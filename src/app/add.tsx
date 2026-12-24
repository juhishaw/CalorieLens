import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ManualAdd } from '../components/add/ManualAdd';
import { PhotoAdd } from '../components/add/PhotoAdd';
import { ScanAdd } from '../components/add/ScanAdd';
import { SearchAdd } from '../components/add/SearchAdd';
import { MealPicker, Segmented } from '../components/ui';
import { formatDayLabel, mealForNow } from '../lib/dates';
import { IS_PUBLIC } from '../lib/edition';
import { useStore } from '../lib/store';
import { centered, useTheme } from '../lib/theme';
import { MEALS, type Meal, type NewEntry } from '../lib/types';

type Mode = 'search' | 'scan' | 'manual' | 'photo';

const MODES: { key: Mode; label: string }[] = [
  { key: 'search', label: 'Search' },
  { key: 'scan', label: 'Scan' },
  { key: 'manual', label: 'Manual' },
  // Photo estimates need an API key, so the public edition leaves them out.
  ...(IS_PUBLIC ? [] : [{ key: 'photo' as const, label: 'Photo' }]),
];

export default function AddScreen() {
  const t = useTheme();
  const params = useLocalSearchParams<{ meal?: string }>();
  const { addEntries, selectedDate } = useStore();
  const [mode, setMode] = useState<Mode>('search');
  const [meal, setMeal] = useState<Meal>(mealForNow());
  // Bumped after each add so the active form remounts with fresh state.
  const [formKey, setFormKey] = useState(0);
  // Name carried from a search with no match into the Manual form.
  const [manualName, setManualName] = useState('');

  // Tabs keep this screen mounted, so follow the ?meal= param whenever it changes.
  const [seenParam, setSeenParam] = useState<string | undefined>(undefined);
  if (params.meal !== seenParam) {
    setSeenParam(params.meal);
    if (params.meal && MEALS.some((m) => m.key === params.meal)) setMeal(params.meal as Meal);
  }

  const onAdd = (items: NewEntry[]) => {
    addEntries(items, meal);
    setFormKey((k) => k + 1);
    router.navigate('/');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ backgroundColor: t.bg }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ gap: 8 }}>
          <Text style={[styles.caption, { color: t.muted }]}>
            Logging to {formatDayLabel(selectedDate)}
          </Text>
          <MealPicker value={meal} onChange={setMeal} />
        </View>
        <Segmented
          options={MODES}
          value={mode}
          onChange={(m) => {
            setManualName('');
            setMode(m);
          }}
        />
        {mode === 'search' && (
          <SearchAdd
            key={formKey}
            onAdd={onAdd}
            onCreate={(name) => {
              setManualName(name);
              setMode('manual');
            }}
          />
        )}
        {mode === 'scan' && <ScanAdd key={formKey} onAdd={onAdd} />}
        {mode === 'manual' && <ManualAdd key={`${formKey}-${manualName}`} onAdd={onAdd} initialName={manualName} />}
        {mode === 'photo' && <PhotoAdd key={formKey} onAdd={onAdd} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { ...centered, padding: 16, gap: 14, paddingBottom: 48 },
  caption: { fontSize: 13, fontWeight: '600' },
});
