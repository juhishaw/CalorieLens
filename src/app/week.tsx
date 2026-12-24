import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BarChart } from '../components/BarChart';
import { DEFAULT_SLEEP_GOAL, fmtSleep } from '../components/SleepCard';
import { Card } from '../components/ui';
import { formatDayLabel, fromDayKey, shiftDay, toDayKey } from '../lib/dates';
import { useStore } from '../lib/store';
import { centered, useTheme } from '../lib/theme';

interface DayStat {
  date: string;
  logged: boolean;
  kcal: number;
  protein: number;
  burned: number;
  sleepMin: number | null;
  steps: number | null;
}

const shortDay = (key: string) =>
  fromDayKey(key).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2) + ' ' + fromDayKey(key).getDate();
const shortDate = (key: string) => fromDayKey(key).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export default function WeekScreen() {
  const t = useTheme();
  const { entries, workouts, sleeps, settings, setSelectedDate } = useStore();
  const [end, setEnd] = useState(toDayKey());
  const [sel, setSel] = useState<number | null>(null);

  const days: DayStat[] = useMemo(() => {
    const keys = Array.from({ length: 7 }, (_, i) => shiftDay(end, i - 6));
    return keys.map((date) => {
      const es = entries.filter((e) => e.date === date);
      return {
        date,
        logged: es.length > 0,
        kcal: es.reduce((s, e) => s + e.calories, 0),
        protein: es.reduce((s, e) => s + e.protein, 0),
        burned: workouts.filter((w) => w.date === date).reduce((s, w) => s + w.activeKcal, 0),
        sleepMin: sleeps.find((s) => s.date === date)?.minutes ?? null,
        // Steps from the daily steps log, or from imported watch activity.
        steps: workouts.filter((w) => w.date === date).reduce((s, w) => s + (w.steps ?? 0), 0) || null,
      };
    });
  }, [entries, workouts, sleeps, end]);

  const logged = days.filter((d) => d.logged);
  const n = logged.length;
  const avg = (k: 'kcal' | 'protein') => (n ? logged.reduce((s, d) => s + d[k], 0) / n : 0);
  const goal = settings.dailyGoal;
  const pTarget = settings.proteinTarget;
  const onCalories = logged.filter((d) => Math.abs(d.kcal - goal) <= goal * 0.1).length;
  const proteinHit = pTarget ? logged.filter((d) => d.protein >= pTarget * 0.9).length : 0;
  const slept = days.filter((d) => d.sleepMin !== null);
  const avgSleep = slept.length ? slept.reduce((s, d) => s + d.sleepMin!, 0) / slept.length : null;
  const sleepGoal = settings.sleepGoalMin ?? DEFAULT_SLEEP_GOAL;
  const stepDays = days.filter((d) => d.steps !== null);
  const avgSteps = stepDays.length ? stepDays.reduce((s, d) => s + d.steps!, 0) / stepDays.length : null;
  const stepsGoal = settings.stepsGoal ?? 8000;
  const burnedWeek = days.reduce((s, d) => s + d.burned, 0);

  // Default selection: the latest logged day in view.
  const lastLogged = days.map((d) => d.logged).lastIndexOf(true);
  const selected = sel ?? (lastLogged >= 0 ? lastLogged : null);
  const day = selected !== null ? days[selected] : null;
  const isCurrent = end === toDayKey();

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.content}>
      <View style={styles.nav}>
        <Pressable hitSlop={12} accessibilityLabel="Previous week" onPress={() => { setEnd(shiftDay(end, -7)); setSel(null); }}>
          <Ionicons name="chevron-back" size={24} color={t.text} />
        </Pressable>
        <Pressable onPress={() => { setEnd(toDayKey()); setSel(null); }} disabled={isCurrent}>
          <Text style={[styles.range, { color: t.text }]}>
            {shortDate(days[0].date)} – {shortDate(end)}
          </Text>
          {!isCurrent && <Text style={{ color: t.accent, fontSize: 12, textAlign: 'center' }}>Back to this week</Text>}
        </Pressable>
        <Pressable hitSlop={12} accessibilityLabel="Next week" onPress={() => { setEnd(shiftDay(end, 7)); setSel(null); }}>
          <Ionicons name="chevron-forward" size={24} color={t.text} />
        </Pressable>
      </View>

      <View style={styles.tiles}>
        <Tile label="Avg calories" value={n ? Math.round(avg('kcal')).toLocaleString() : '—'} sub={`goal ${goal.toLocaleString()}`} />
        <Tile label="Avg protein" value={n ? `${Math.round(avg('protein'))} g` : '—'} sub={pTarget ? `target ${pTarget} g` : 'no target'} />
      </View>
      <View style={styles.tiles}>
        <Tile label="Calories on target" value={n ? `${onCalories} / ${n}` : '—'} sub="days within ±10%" />
        <Tile label="Protein hit" value={n && pTarget ? `${proteinHit} / ${n}` : '—'} sub="days ≥ 90% of target" />
      </View>
      <View style={styles.tiles}>
        <Tile label="Avg sleep" value={avgSleep !== null ? fmtSleep(avgSleep) : '—'} sub={`goal ${fmtSleep(sleepGoal)}`} />
        <Tile
          label="Nights ≥ 7 h"
          value={slept.length ? `${slept.filter((d) => d.sleepMin! >= 420).length} / ${slept.length}` : '—'}
          sub="nights logged"
        />
      </View>
      <View style={styles.tiles}>
        <Tile
          label="Avg steps"
          value={avgSteps !== null ? Math.round(avgSteps).toLocaleString() : '—'}
          sub={`goal ${stepsGoal.toLocaleString()}`}
        />
        <Tile label="Active kcal" value={burnedWeek ? burnedWeek.toLocaleString() : '—'} sub="steps + workouts, 7 days" />
      </View>

      {n === 0 ? (
        <Card>
          <Text style={{ color: t.muted, textAlign: 'center' }}>Nothing logged in these 7 days.</Text>
        </Card>
      ) : (
        <>
          <Card style={{ gap: 8 }}>
            <Text style={[styles.title, { color: t.text }]}>Calories</Text>
            <BarChart
              values={days.map((d) => (d.logged ? d.kcal : null))}
              labels={days.map((d) => shortDay(d.date))}
              target={goal}
              targetLabel={`Goal ${goal.toLocaleString()}`}
              color={t.accent}
              selected={selected}
              onSelect={setSel}
            />
          </Card>
          <Card style={{ gap: 8 }}>
            <Text style={[styles.title, { color: t.text }]}>Protein (g)</Text>
            <BarChart
              values={days.map((d) => (d.logged ? d.protein : null))}
              labels={days.map((d) => shortDay(d.date))}
              target={pTarget}
              targetLabel={pTarget ? `Target ${pTarget} g` : undefined}
              color={t.protein}
              selected={selected}
              onSelect={setSel}
            />
          </Card>

          {slept.length > 0 && (
            <Card style={{ gap: 8 }}>
              <Text style={[styles.title, { color: t.text }]}>Sleep (hours)</Text>
              <BarChart
                values={days.map((d) => (d.sleepMin !== null ? Math.round((d.sleepMin / 60) * 10) / 10 : null))}
                labels={days.map((d) => shortDay(d.date))}
                target={sleepGoal / 60}
                targetLabel={`Goal ${fmtSleep(sleepGoal)}`}
                color={t.fat}
                selected={selected}
                onSelect={setSel}
                decimals={1}
              />
            </Card>
          )}

          {stepDays.length > 0 && (
            <Card style={{ gap: 8 }}>
              <Text style={[styles.title, { color: t.text }]}>Steps</Text>
              <BarChart
                values={days.map((d) => d.steps)}
                labels={days.map((d) => shortDay(d.date))}
                target={stepsGoal}
                targetLabel={`Goal ${stepsGoal.toLocaleString()}`}
                color={t.accent}
                selected={selected}
                onSelect={setSel}
              />
            </Card>
          )}

          {day && (
            <Card style={{ gap: 10 }}>
              <View style={styles.rowBetween}>
                <Text style={[styles.title, { color: t.text }]}>{formatDayLabel(day.date)}</Text>
                <Pressable
                  onPress={() => {
                    setSelectedDate(day.date);
                    router.navigate('/');
                  }}
                >
                  <Text style={{ color: t.accent, fontWeight: '700' }}>Open day ›</Text>
                </Pressable>
              </View>
              {day.logged ? (
                <Text style={{ color: t.muted }}>
                  {Math.round(day.kcal).toLocaleString()} kcal ({signed(day.kcal - goal)} vs goal) ·{' '}
                  {Math.round(day.protein)} g protein{pTarget ? ` (${signed(day.protein - pTarget)} g)` : ''}
                  {day.burned ? ` · ${day.burned} kcal burned` : ''}
                  {day.sleepMin !== null ? ` · slept ${fmtSleep(day.sleepMin)}` : ''}
                </Text>
              ) : (
                <Text style={{ color: t.muted }}>Nothing logged.</Text>
              )}
            </Card>
          )}

          {/* Table view of the same numbers. */}
          <Card style={{ paddingVertical: 6 }}>
            <View style={[styles.tr, { borderBottomColor: t.border }]}>
              {['Day', 'kcal', 'Protein', 'Burned', 'Sleep'].map((h, i) => (
                <Text key={h} style={[styles.th, { color: t.muted, textAlign: i ? 'right' : 'left' }]}>{h}</Text>
              ))}
            </View>
            {days.map((d, i) => (
              <Pressable key={d.date} onPress={() => setSel(i)} style={[styles.tr, { borderBottomColor: t.border }]}>
                <Text style={[styles.td, { color: selected === i ? t.text : t.muted, fontWeight: selected === i ? '700' : '400' }]}>
                  {shortDay(d.date)}
                </Text>
                <Text style={[styles.td, styles.num, { color: t.text }]}>{d.logged ? Math.round(d.kcal).toLocaleString() : '—'}</Text>
                <Text style={[styles.td, styles.num, { color: t.text }]}>{d.logged ? `${Math.round(d.protein)} g` : '—'}</Text>
                <Text style={[styles.td, styles.num, { color: t.text }]}>{d.burned || '—'}</Text>
                <Text style={[styles.td, styles.num, { color: t.text }]}>
                  {d.sleepMin !== null ? `${Math.floor(d.sleepMin / 60)}h${String(d.sleepMin % 60).padStart(2, '0')}` : '—'}
                </Text>
              </Pressable>
            ))}
          </Card>
        </>
      )}
    </ScrollView>
  );
}

const signed = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(Math.round(n)).toLocaleString()}`;

function Tile({ label, value, sub }: { label: string; value: string; sub: string }) {
  const t = useTheme();
  return (
    <Card style={{ flex: 1, gap: 2, paddingVertical: 12 }}>
      <Text style={{ color: t.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <Text style={{ color: t.text, fontSize: 22, fontWeight: '800' }}>{value}</Text>
      <Text style={{ color: t.muted, fontSize: 11 }}>{sub}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { ...centered, padding: 16, gap: 12, paddingBottom: 40 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  range: { fontSize: 17, fontWeight: '800', textAlign: 'center' },
  tiles: { flexDirection: 'row', gap: 12 },
  title: { fontSize: 16, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tr: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  th: { flex: 1, fontSize: 12, fontWeight: '700' },
  td: { flex: 1, fontSize: 14 },
  num: { textAlign: 'right', fontVariant: ['tabular-nums'] },
});
