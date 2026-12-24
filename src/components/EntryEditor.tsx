import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useStore } from '../lib/store';
import { centered, useTheme } from '../lib/theme';
import type { Entry, Meal } from '../lib/types';
import { Button, Field, MealPicker } from './ui';

const toNum = (s: string) => {
  const n = parseFloat(s.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};
const str = (n: number) => String(Math.round(n * 10) / 10);

/** Bottom-sheet editor for one diary entry. Render with a `key` so each entry starts fresh. */
export function EntryEditor({ entry, onClose }: { entry: Entry | null; onClose: () => void }) {
  return (
    <Modal visible={!!entry} transparent animationType="slide" onRequestClose={onClose}>
      {entry ? <EditorBody key={entry.id} entry={entry} onClose={onClose} /> : null}
    </Modal>
  );
}

/** How an entry's portion splits into quantity × unit, so quantity edits can rescale it. */
function parsePortion(e: Entry): { qty: number; unit: string } {
  if (e.servings && e.unit) return { qty: e.servings, unit: e.unit };
  const p = (e.portion ?? '').trim();
  const times = p.match(/^(\d+(?:\.\d+)?)\s*×\s*(.+)$/);
  if (times) return { qty: parseFloat(times[1]), unit: times[2] };
  const grams = p.match(/^(\d+(?:\.\d+)?)\s*(g|ml)$/i);
  if (grams) return { qty: parseFloat(grams[1]), unit: grams[2].toLowerCase() };
  return { qty: 1, unit: p || '1 serving' };
}

const isMass = (unit: string) => unit === 'g' || unit === 'ml';
const fmtQty = (q: number) => String(Math.round(q * 100) / 100);
const portionFor = (qty: number, unit: string) =>
  isMass(unit) ? `${fmtQty(qty)} ${unit}` : qty === 1 ? unit : `${fmtQty(qty)} × ${unit}`;

function EditorBody({ entry, onClose }: { entry: Entry; onClose: () => void }) {
  const t = useTheme();
  const { updateEntry } = useStore();
  const base = parsePortion(entry);
  // Nutrition for one unit, derived from the entry as logged.
  const per = {
    calories: entry.calories / base.qty,
    protein: entry.protein / base.qty,
    carbs: entry.carbs / base.qty,
    fat: entry.fat / base.qty,
  };
  const step = isMass(base.unit) ? 10 : 0.5;

  const [name, setName] = useState(entry.name);
  const [unit, setUnit] = useState(base.unit);
  const [qty, setQty] = useState(fmtQty(base.qty));
  const [meal, setMeal] = useState<Meal>(entry.meal);
  const [kcal, setKcal] = useState(str(entry.calories));
  const [protein, setProtein] = useState(str(entry.protein));
  const [carbs, setCarbs] = useState(str(entry.carbs));
  const [fat, setFat] = useState(str(entry.fat));

  const q = toNum(qty);
  const values = [kcal, protein, carbs, fat].map(toNum);
  const valid = name.trim().length > 0 && q > 0 && values.every((v) => !Number.isNaN(v));

  /** Changing the quantity rescales calories and macros from the per-unit values. */
  const applyQty = (text: string) => {
    setQty(text);
    const n = toNum(text);
    if (!(n > 0)) return;
    setKcal(String(Math.round(per.calories * n)));
    setProtein(str(per.protein * n));
    setCarbs(str(per.carbs * n));
    setFat(str(per.fat * n));
  };
  const bump = (dir: 1 | -1) => {
    const next = Math.max(step, (Number.isNaN(q) ? base.qty : q) + dir * step);
    applyQty(fmtQty(next));
  };

  const save = () => {
    if (!valid) return;
    const [k, p, c, f] = values;
    updateEntry(entry.id, {
      name: name.trim(),
      portion: portionFor(q, unit.trim() || '1 serving'),
      servings: q,
      unit: unit.trim() || '1 serving',
      meal,
      calories: Math.round(k),
      protein: Math.round(p * 10) / 10,
      carbs: Math.round(c * 10) / 10,
      fat: Math.round(f * 10) / 10,
      // Extras follow the quantity change.
      ...(entry.sugar != null ? { sugar: Math.round(((entry.sugar * q) / base.qty) * 10) / 10 } : {}),
      ...(entry.fiber != null ? { fiber: Math.round(((entry.fiber * q) / base.qty) * 10) / 10 } : {}),
    });
    onClose();
  };

  return (
    <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close editor" />
      <View style={[styles.sheet, { backgroundColor: t.card }]}>
        <View style={[styles.handle, { backgroundColor: t.border }]} />
        <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 8 }} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: t.text }]}>Edit entry</Text>
          <Field label="Name" value={name} onChangeText={setName} multiline />

          <View style={{ gap: 6 }}>
            <Text style={[styles.label, { color: t.muted }]}>Quantity</Text>
            <View style={styles.qtyRow}>
              <Pressable onPress={() => bump(-1)} accessibilityLabel="Less" style={[styles.stepBtn, { backgroundColor: t.accentSoft }]}>
                <Ionicons name="remove" size={22} color={t.accent} />
              </Pressable>
              <Field value={qty} onChangeText={applyQty} keyboardType="decimal-pad" style={{ flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '800' }} />
              <Pressable onPress={() => bump(1)} accessibilityLabel="More" style={[styles.stepBtn, { backgroundColor: t.accentSoft }]}>
                <Ionicons name="add" size={22} color={t.accent} />
              </Pressable>
            </View>
            <Text style={{ color: t.muted, fontSize: 12 }}>
              {isMass(unit) ? `in ${unit}` : `× ${unit}`} → {portionFor(Number.isNaN(q) ? 0 : q, unit)} ·{' '}
              {Math.round(per.calories * (Number.isNaN(q) ? 0 : q))} kcal
            </Text>
          </View>
          <Field
            label="Unit (one serving)"
            value={unit}
            onChangeText={setUnit}
            placeholder="e.g. 1 roti, 1 bowl (~150g)"
            multiline
          />

          <View style={{ gap: 6 }}>
            <Text style={[styles.label, { color: t.muted }]}>Meal</Text>
            <MealPicker value={meal} onChange={setMeal} />
          </View>
          <Text style={{ color: t.muted, fontSize: 12 }}>Totals update with the quantity; you can also override them.</Text>
          <Field label="Calories (kcal)" value={kcal} onChangeText={setKcal} keyboardType="decimal-pad" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="Protein g" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" style={{ flex: 1 }} />
            <Field label="Carbs g" value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" style={{ flex: 1 }} />
            <Field label="Fat g" value={fat} onChangeText={setFat} keyboardType="decimal-pad" style={{ flex: 1 }} />
          </View>
          {!valid && <Text style={{ color: t.danger, fontSize: 13 }}>Name, quantity and all numbers are required.</Text>}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Cancel" variant="secondary" onPress={onClose} style={{ flex: 1 }} />
            <Button title="Save" onPress={save} disabled={!valid} style={{ flex: 1 }} />
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    ...centered,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    paddingBottom: 32,
    maxHeight: '90%',
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: 8 },
  title: { fontSize: 20, fontWeight: '800' },
  label: { fontSize: 13, fontWeight: '600' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
