import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { confirm } from '../lib/confirm';
import { useStore } from '../lib/store';
import { centered, useTheme } from '../lib/theme';
import { Button, Card, Field } from './ui';

export const DEFAULT_SLEEP_GOAL = 480;
export const fmtSleep = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (!h) return `${m} m`;
  return m ? `${h} h ${m} m` : `${h} h`;
};

/** Last night's sleep for the selected day, against the sleep goal. */
export function SleepCard({ date }: { date: string }) {
  const t = useTheme();
  const { sleeps, settings, removeSleep } = useStore();
  const [editing, setEditing] = useState(false);
  const log = sleeps.find((s) => s.date === date);
  const goal = settings.sleepGoalMin ?? DEFAULT_SLEEP_GOAL;
  const pct = log ? Math.min(log.minutes / goal, 1) : 0;
  const short = log ? goal - log.minutes : 0;

  return (
    <Card style={{ gap: 10 }}>
      <View style={styles.header}>
        <Ionicons name="moon-outline" size={18} color={t.protein} />
        <Text style={[styles.title, { color: t.text }]}>Sleep</Text>
        {log ? (
          <Pressable hitSlop={10} onPress={() => setEditing(true)} accessibilityLabel="Edit sleep">
            <Ionicons name="pencil" size={16} color={t.accent} />
          </Pressable>
        ) : null}
      </View>

      {log ? (
        <>
          <View style={styles.row}>
            <Text style={{ color: t.text, fontSize: 26, fontWeight: '800' }}>{fmtSleep(log.minutes)}</Text>
            <Text style={{ color: t.muted }}>goal {fmtSleep(goal)}</Text>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: t.track, overflow: 'hidden' }}>
            <View style={{ width: `${Math.round(pct * 100)}%`, height: '100%', backgroundColor: t.protein }} />
          </View>
          <Text style={{ color: t.muted, fontSize: 12 }}>
            {[
              short > 0 ? `${fmtSleep(short)} short of goal` : 'Goal met',
              log.score !== undefined && `score ${log.score}`,
              log.consistency !== undefined && `consistency ${log.consistency}%`,
              log.wasoMin !== undefined && `awake ${log.wasoMin} m`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {short >= 90 && (
            <Text style={{ color: t.carbs, fontSize: 12 }}>
              Short nights raise hunger the next day — expect cravings and keep protein high.
            </Text>
          )}
        </>
      ) : (
        <Pressable onPress={() => setEditing(true)} style={styles.logRow}>
          <Ionicons name="add" size={18} color={t.accent} />
          <Text style={{ color: t.accent, fontWeight: '700' }}>Log last night&apos;s sleep</Text>
        </Pressable>
      )}

      <Modal visible={editing} transparent animationType="slide" onRequestClose={() => setEditing(false)}>
        {editing ? (
          <SleepForm
            date={date}
            onClose={() => setEditing(false)}
            onDelete={
              log
                ? async () => {
                    if (await confirm('Remove sleep?', fmtSleep(log.minutes), 'Remove')) {
                      removeSleep(date);
                      setEditing(false);
                    }
                  }
                : undefined
            }
          />
        ) : null}
      </Modal>
    </Card>
  );
}

function SleepForm({ date, onClose, onDelete }: { date: string; onClose: () => void; onDelete?: () => void }) {
  const t = useTheme();
  const { sleeps, setSleep } = useStore();
  const existing = sleeps.find((s) => s.date === date);
  const [h, setH] = useState(existing ? String(Math.floor(existing.minutes / 60)) : '');
  const [m, setM] = useState(existing ? String(existing.minutes % 60) : '');
  const [score, setScore] = useState(existing?.score !== undefined ? String(existing.score) : '');
  const n = (s: string) => {
    const v = parseInt(s, 10);
    return Number.isFinite(v) && v >= 0 ? v : NaN;
  };
  const minutes = (n(h) || 0) * 60 + (n(m) || 0);
  const valid = minutes > 0 && minutes <= 16 * 60 && (m === '' || n(m) < 60) && (score === '' || n(score) <= 100);

  return (
    <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { backgroundColor: t.card }]}>
        <Text style={{ color: t.text, fontSize: 20, fontWeight: '800' }}>Last night&apos;s sleep</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Field label="Hours" value={h} onChangeText={setH} keyboardType="number-pad" style={{ flex: 1 }} />
          <Field label="Minutes" value={m} onChangeText={setM} keyboardType="number-pad" style={{ flex: 1 }} />
          <Field label="Score" value={score} onChangeText={setScore} keyboardType="number-pad" placeholder="opt." style={{ flex: 1 }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {onDelete ? <Button title="Remove" variant="secondary" onPress={onDelete} style={{ flex: 1 }} /> : null}
          <Button title="Cancel" variant="secondary" onPress={onClose} style={{ flex: 1 }} />
          <Button
            title="Save"
            disabled={!valid}
            style={{ flex: 1 }}
            onPress={() => {
              setSleep(date, {
                minutes,
                ...(score !== '' ? { score: n(score) } : {}),
                ...(existing?.consistency !== undefined ? { consistency: existing.consistency } : {}),
                ...(existing?.wasoMin !== undefined ? { wasoMin: existing.wasoMin } : {}),
              });
              onClose();
            }}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 17, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { ...centered, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 32, gap: 14 },
});
