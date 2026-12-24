import { StyleSheet, Text, View } from 'react-native';

import { fromDayKey, shiftDay, toDayKey } from '../lib/dates';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';
import { Card } from './ui';

const fmt1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${fmt1(Math.abs(n))} kg`;

/** Weigh-in history: latest weight, change over 7 and 30 days, and whether it matches the goal. */
export function WeightTrend() {
  const t = useTheme();
  const { settings } = useStore();
  // Before the log existed, the saved weight is the only weigh-in.
  const log =
    settings.weightLog?.length || !settings.weightKg
      ? (settings.weightLog ?? [])
      : [{ date: settings.bodyUpdatedAt ? toDayKey(new Date(settings.bodyUpdatedAt)) : toDayKey(), kg: settings.weightKg }];
  if (!log.length) return null;

  const latest = log[log.length - 1];
  // The most recent weigh-in on or before `days` ago.
  const before = (days: number) => {
    const cutoff = shiftDay(latest.date, -days);
    return [...log].reverse().find((w) => w.date <= cutoff);
  };
  const week = before(7);
  const month = before(30);
  const first = log[0];
  const spanDays = Math.max(1, (fromDayKey(latest.date).getTime() - fromDayKey(first.date).getTime()) / 86400000);
  const perWeek = log.length > 1 && spanDays >= 6 ? ((latest.kg - first.kg) / spanDays) * 7 : null;

  const goal = settings.goal;
  let note: string | null = null;
  if (perWeek !== null && goal) {
    if (goal === 'lose') note = perWeek < -1 ? 'Dropping fast — over 1 kg a week can cost muscle. Consider eating a little more.' : perWeek <= -0.2 ? 'On track for steady fat loss.' : 'Not dropping yet — check portions or lower the calorie goal by ~150.';
    else if (goal === 'gain') note = perWeek > 0.5 ? 'Gaining quickly — some of it may be fat. Consider a smaller surplus.' : perWeek >= 0.1 ? 'On track for a lean gain.' : 'Not gaining yet — add ~150 kcal a day.';
    else note = Math.abs(perWeek) <= 0.25 ? 'Weight is steady — calories match your needs.' : perWeek > 0 ? 'Creeping up — your maintenance may be lower than estimated.' : 'Drifting down — your maintenance may be higher than estimated.';
  }

  const recent = log.slice(-7);
  const lo = Math.min(...recent.map((w) => w.kg));
  const hi = Math.max(...recent.map((w) => w.kg));

  return (
    <Card style={{ gap: 12 }}>
      <View style={styles.rowBetween}>
        <Text style={[styles.title, { color: t.text }]}>Weight trend</Text>
        <Text style={{ color: t.muted, fontSize: 12 }}>
          {log.length} weigh-in{log.length === 1 ? '' : 's'}
        </Text>
      </View>

      <View style={styles.stats}>
        <Stat label="Latest" value={`${fmt1(latest.kg)} kg`} />
        <Stat label="7 days" value={week ? signed(latest.kg - week.kg) : '—'} />
        <Stat label="30 days" value={month ? signed(latest.kg - month.kg) : '—'} />
      </View>

      {recent.length > 1 ? (
        <View style={styles.bars}>
          {recent.map((w) => (
            <View key={w.date} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <Text style={{ color: t.muted, fontSize: 10 }}>{fmt1(w.kg)}</Text>
              <View
                style={{
                  width: '60%',
                  height: 12 + (hi > lo ? ((w.kg - lo) / (hi - lo)) * 40 : 20),
                  borderRadius: 4,
                  backgroundColor: w.date === latest.date ? t.accent : t.accentSoft,
                }}
              />
              <Text style={{ color: t.muted, fontSize: 10 }}>
                {fromDayKey(w.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <Text style={{ color: t.muted, fontSize: 12, lineHeight: 17 }}>
        {note ??
          (latest.date === toDayKey()
            ? 'Weigh in once or twice a week, same time of day (morning, before eating). After a couple of weeks this shows whether your calorie goal is working.'
            : 'Update your weight above whenever you weigh in — a few weeks of weigh-ins show whether your calorie goal is working.')}
      </Text>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ color: t.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stats: { flexDirection: 'row' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
});
