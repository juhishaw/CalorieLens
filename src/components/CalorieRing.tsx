import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '../lib/theme';

export function CalorieRing({ eaten, goal, size = 180 }: { eaten: number; goal: number; size?: number }) {
  const t = useTheme();
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const pct = goal > 0 ? Math.min(eaten / goal, 1) : 0;
  const over = eaten > goal;
  const remaining = Math.round(goal - eaten);

  return (
    <View style={{ width: size, height: size }} accessibilityLabel={`${Math.round(eaten)} of ${goal} calories eaten`}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={t.track} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={over ? t.danger : t.accent}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - pct)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={StyleSheet.absoluteFill}>
        <View style={styles.center}>
          <Text style={[styles.big, { color: over ? t.danger : t.text }]}>{Math.abs(remaining)}</Text>
          <Text style={{ color: t.muted, fontSize: 13 }}>{over ? 'kcal over' : 'kcal left'}</Text>
        </View>
      </View>
    </View>
  );
}

export function MacroBar({
  label,
  grams,
  color,
  total,
  target,
}: {
  label: string;
  grams: number;
  color: string;
  /** Sum of all macros eaten — used for the bar when no target is set. */
  total: number;
  /** Daily target in grams; when set, the bar shows progress toward it. */
  target?: number;
}) {
  const t = useTheme();
  const pct = target ? Math.min(grams / target, 1) : total > 0 ? grams / total : 0;
  const over = !!target && grams > target * 1.1;
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Text style={{ color: t.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: t.track, overflow: 'hidden' }}>
        <View style={{ width: `${Math.round(pct * 100)}%`, height: '100%', backgroundColor: over ? t.danger : color }} />
      </View>
      <Text style={{ color: over ? t.danger : t.text, fontSize: 14, fontWeight: '700' }}>
        {Math.round(grams)}
        {target ? <Text style={{ color: t.muted, fontWeight: '500' }}> / {target}</Text> : null} g
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  big: { fontSize: 38, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
