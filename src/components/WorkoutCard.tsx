import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { estimateStepsKcal, STEPS_TYPE, stepsToKm } from '../lib/activity';
import { confirm } from '../lib/confirm';
import { useStore } from '../lib/store';
import { centered, useTheme } from '../lib/theme';
import type { Workout } from '../lib/types';
import { Button, Card, Field } from './ui';

const TYPES = ['Strength training', 'Walk', 'Run', 'Yoga', 'Cycling', 'Other'];

export const fmtDuration = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h} hr ${m} min` : `${m} min`;
};

/** Exercise for the selected day, plus whether its calories are added to the day's goal. */
export function WorkoutCard({ workouts: all, date }: { workouts: Workout[]; date: string }) {
  const t = useTheme();
  const { settings, updateSettings, removeWorkout } = useStore();
  const [adding, setAdding] = useState(false);
  const [editingSteps, setEditingSteps] = useState(false);
  const active = all.reduce((s, w) => s + w.activeKcal, 0);
  const stepsLog = all.find((w) => w.type === STEPS_TYPE);
  const workouts = all.filter((w) => w !== stepsLog);
  const stepsGoal = settings.stepsGoal ?? 8000;

  return (
    <Card style={{ paddingVertical: 12 }}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: t.text }]}>Exercise</Text>
        <Text style={{ color: t.muted, fontWeight: '600' }}>{active ? `${active} kcal burned` : ''}</Text>
      </View>

      <Pressable
        onPress={() => setEditingSteps(true)}
        style={[styles.row, { borderTopColor: t.border }]}
        accessibilityLabel={stepsLog ? 'Edit steps' : 'Log steps'}
      >
        <Ionicons name="footsteps-outline" size={18} color={t.accent} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }}>
            {stepsLog?.steps ? `${stepsLog.steps.toLocaleString()} steps` : 'Steps'}
          </Text>
          {stepsLog?.steps ? (
            <>
              <View style={[styles.track, { backgroundColor: t.accentSoft }]}>
                <View
                  style={{
                    width: `${Math.min(100, (stepsLog.steps / stepsGoal) * 100)}%`,
                    height: '100%',
                    borderRadius: 3,
                    backgroundColor: t.accent,
                  }}
                />
              </View>
              <Text style={{ color: t.muted, fontSize: 12 }}>
                {[
                  `goal ${stepsGoal.toLocaleString()}`,
                  stepsLog.distanceKm && `${stepsLog.distanceKm} km`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </>
          ) : (
            <Text style={{ color: t.muted, fontSize: 12 }}>Tap to add today&apos;s steps from your phone or watch</Text>
          )}
        </View>
        {stepsLog ? (
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: t.text, fontWeight: '700' }}>{stepsLog.activeKcal}</Text>
            <Text style={{ color: t.muted, fontSize: 11 }}>active kcal</Text>
          </View>
        ) : (
          <Ionicons name="add-circle-outline" size={22} color={t.accent} />
        )}
      </Pressable>

      {workouts.map((w) => (
        <View key={w.id} style={[styles.row, { borderTopColor: t.border }]}>
          <Ionicons name="barbell-outline" size={18} color={t.accent} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }}>{w.type}</Text>
            <Text style={{ color: t.muted, fontSize: 12 }}>
              {[
                fmtDuration(w.durationMin) + (w.steps ? ' active' : ''),
                w.startTime && `started ${w.startTime}`,
                w.avgHr && `avg ${w.avgHr} bpm`,
                w.steps && `${w.steps.toLocaleString()} steps`,
                w.distanceKm && `${w.distanceKm} km`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: t.text, fontWeight: '700' }}>{w.activeKcal}</Text>
            <Text style={{ color: t.muted, fontSize: 11 }}>active kcal</Text>
          </View>
          <Pressable
            hitSlop={10}
            accessibilityLabel={`Delete ${w.type}`}
            onPress={async () => {
              if (await confirm('Remove workout?', `${w.type} · ${w.activeKcal} kcal`)) removeWorkout(w.id);
            }}
          >
            <Ionicons name="trash-outline" size={18} color={t.danger} />
          </Pressable>
        </View>
      ))}

      {all.length > 0 && (
        <View style={[styles.row, { borderTopColor: t.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontWeight: '600' }}>Eat back workout calories</Text>
            <Text style={{ color: t.muted, fontSize: 12 }}>
              {settings.eatBackExercise
                ? `On: today's goal is ${settings.dailyGoal} + ${active} = ${settings.dailyGoal + active} kcal.`
                : `Off: goal stays ${settings.dailyGoal} kcal. Turn on to raise it by the ${active} kcal burned. Keep off if your goal already includes gym days.`}
            </Text>
          </View>
          <Switch
            value={!!settings.eatBackExercise}
            onValueChange={(v) => updateSettings({ eatBackExercise: v })}
            trackColor={{ true: t.accent }}
          />
        </View>
      )}

      <Pressable onPress={() => setAdding(true)} style={[styles.addRow, { borderTopColor: t.border }]}>
        <Ionicons name="add" size={18} color={t.accent} />
        <Text style={{ color: t.accent, fontWeight: '700' }}>Log workout</Text>
      </Pressable>

      <Modal visible={adding} transparent animationType="slide" onRequestClose={() => setAdding(false)}>
        {adding ? <WorkoutForm onClose={() => setAdding(false)} /> : null}
      </Modal>
      <Modal visible={editingSteps} transparent animationType="slide" onRequestClose={() => setEditingSteps(false)}>
        {editingSteps ? <StepsForm date={date} current={stepsLog} onClose={() => setEditingSteps(false)} /> : null}
      </Modal>
    </Card>
  );
}

function StepsForm({ date, current, onClose }: { date: string; current?: Workout; onClose: () => void }) {
  const t = useTheme();
  const { settings, updateSettings, setSteps } = useStore();
  const [steps, setStepsText] = useState(current?.steps ? String(current.steps) : '');
  const [kcal, setKcal] = useState('');
  const [goal, setGoal] = useState(String(settings.stepsGoal ?? 8000));

  const n = parseInt(steps.replace(/[^0-9]/g, ''), 10) || 0;
  const est = estimateStepsKcal(n, settings.weightKg, settings.heightCm);
  const typed = parseInt(kcal, 10);
  const km = stepsToKm(n, settings.heightCm);
  const goalN = parseInt(goal, 10);

  const save = () => {
    setSteps(date, n, Number.isFinite(typed) && typed >= 0 ? typed : est, n ? km : undefined);
    if (goalN >= 1000 && goalN !== settings.stepsGoal) updateSettings({ stepsGoal: goalN });
    onClose();
  };

  return (
    <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { backgroundColor: t.card }]}>
        <ScrollView contentContainerStyle={{ gap: 14 }} keyboardShouldPersistTaps="handled">
          <Text style={{ color: t.text, fontSize: 20, fontWeight: '800' }}>Steps</Text>
          <Field
            label="Steps for the whole day"
            value={steps}
            onChangeText={setStepsText}
            keyboardType="number-pad"
            placeholder="e.g. 8500"
            autoFocus
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field
              label="Active kcal (optional)"
              value={kcal}
              onChangeText={setKcal}
              keyboardType="number-pad"
              placeholder={n ? `≈ ${est}` : 'auto'}
              style={{ flex: 1 }}
            />
            <Field label="Daily goal" value={goal} onChangeText={setGoal} keyboardType="number-pad" style={{ flex: 1 }} />
          </View>
          <Text style={{ color: t.muted, fontSize: 12, lineHeight: 17 }}>
            {n
              ? `≈ ${km} km · about ${est} kcal on top of your resting burn${settings.weightKg ? '' : ' (add your weight in Body for a better estimate)'}. `
              : ''}
            Leave calories empty to use this estimate, or type your watch&apos;s number. Don&apos;t also log the same walk as a
            workout, or it counts twice.
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {current ? (
              <Button
                title="Remove"
                variant="secondary"
                onPress={() => {
                  setSteps(date, 0, 0);
                  onClose();
                }}
                style={{ flex: 1 }}
              />
            ) : (
              <Button title="Cancel" variant="secondary" onPress={onClose} style={{ flex: 1 }} />
            )}
            <Button title="Save" onPress={save} disabled={!n} style={{ flex: 1 }} />
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

function WorkoutForm({ onClose }: { onClose: () => void }) {
  const t = useTheme();
  const { addWorkout } = useStore();
  const [type, setType] = useState(TYPES[0]);
  const [custom, setCustom] = useState('');
  const [duration, setDuration] = useState('');
  const [kcal, setKcal] = useState('');
  const [hr, setHr] = useState('');

  const n = (s: string) => {
    const v = parseInt(s, 10);
    return Number.isFinite(v) && v > 0 ? v : NaN;
  };
  const name = type === 'Other' ? custom.trim() : type;
  const valid = !!name && n(duration) > 0 && n(kcal) > 0;

  const save = () => {
    if (!valid) return;
    addWorkout({
      type: name,
      durationMin: n(duration),
      activeKcal: n(kcal),
      ...(n(hr) > 0 ? { avgHr: n(hr) } : {}),
    });
    onClose();
  };

  return (
    <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { backgroundColor: t.card }]}>
        <ScrollView contentContainerStyle={{ gap: 14 }} keyboardShouldPersistTaps="handled">
          <Text style={{ color: t.text, fontSize: 20, fontWeight: '800' }}>Log workout</Text>
          <View style={styles.chips}>
            {TYPES.map((x) => (
              <Pressable
                key={x}
                onPress={() => setType(x)}
                style={[styles.chip, { backgroundColor: x === type ? t.accent : t.accentSoft }]}
              >
                <Text style={{ color: x === type ? '#fff' : t.accent, fontWeight: '700' }}>{x}</Text>
              </Pressable>
            ))}
          </View>
          {type === 'Other' && <Field label="Activity" value={custom} onChangeText={setCustom} placeholder="e.g. Badminton" />}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="Minutes" value={duration} onChangeText={setDuration} keyboardType="number-pad" style={{ flex: 1 }} />
            <Field label="Active kcal" value={kcal} onChangeText={setKcal} keyboardType="number-pad" style={{ flex: 1 }} />
            <Field label="Avg HR" value={hr} onChangeText={setHr} keyboardType="number-pad" placeholder="opt." style={{ flex: 1 }} />
          </View>
          <Text style={{ color: t.muted, fontSize: 12 }}>
            Use the watch&apos;s <Text style={{ fontWeight: '700' }}>active</Text> calories, not total — total includes what
            you would burn at rest anyway.
          </Text>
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8 },
  title: { fontSize: 17, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { ...centered, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 32, maxHeight: '90%' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
});
