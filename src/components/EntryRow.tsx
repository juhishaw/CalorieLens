import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';

import { confirm } from '../lib/confirm';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';
import type { Entry } from '../lib/types';
import { MacroLine } from './ui';

const SOURCE = {
  photo: { icon: 'camera', label: 'Photo estimate' },
  database: { icon: 'list', label: 'Food list' },
  manual: { icon: 'create', label: 'Entered manually' },
  barcode: { icon: 'barcode-outline', label: 'Barcode scan' },
} as const;

/** A diary entry: tap to expand details, with Edit and Delete actions. */
export function EntryRow({ entry: e, onEdit }: { entry: Entry; onEdit: (e: Entry) => void }) {
  const t = useTheme();
  const { removeEntry } = useStore();
  const [open, setOpen] = useState(false);

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((o) => !o);
  };

  const onDelete = async () => {
    if (await confirm('Remove entry?', `${e.name} · ${e.calories} kcal`)) removeEntry(e.id);
  };

  // Share of this entry's calories from each macro.
  const pKcal = e.protein * 4;
  const cKcal = e.carbs * 4;
  const fKcal = e.fat * 9;
  const macroKcal = pKcal + cKcal + fKcal;
  const pct = (k: number) => (macroKcal > 0 ? Math.round((k / macroKcal) * 100) : 0);

  return (
    <View style={[styles.wrap, { borderTopColor: t.border }]}>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityHint="Shows details and edit options"
        style={styles.row}
      >
        <Ionicons name={SOURCE[e.source].icon} size={16} color={t.muted} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }} numberOfLines={open ? undefined : 1}>
            {e.name}
          </Text>
          {e.portion ? (
            <Text style={{ color: t.muted, fontSize: 12 }} numberOfLines={open ? undefined : 1}>
              {e.portion}
            </Text>
          ) : null}
          {!open && <MacroLine protein={e.protein} carbs={e.carbs} fat={e.fat} />}
        </View>
        <Text style={{ color: t.text, fontWeight: '700' }}>{Math.round(e.calories)}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={t.muted} />
      </Pressable>

      {open && (
        <View style={[styles.details, { backgroundColor: t.bg, borderColor: t.border }]}>
          <View style={styles.statRow}>
            <Stat label="Calories" value={`${Math.round(e.calories)}`} unit="kcal" color={t.accent} />
            <Stat label="Protein" value={fmt(e.protein)} unit="g" sub={`${pct(pKcal)}%`} color={t.protein} />
            <Stat label="Carbs" value={fmt(e.carbs)} unit="g" sub={`${pct(cKcal)}%`} color={t.carbs} />
            <Stat label="Fat" value={fmt(e.fat)} unit="g" sub={`${pct(fKcal)}%`} color={t.fat} />
          </View>
          {macroKcal > 0 && (
            <View style={styles.split}>
              <View style={{ flex: pKcal, backgroundColor: t.protein }} />
              <View style={{ flex: cKcal, backgroundColor: t.carbs }} />
              <View style={{ flex: fKcal, backgroundColor: t.fat }} />
            </View>
          )}
          {e.sugar != null || e.fiber != null ? (
            <Text style={{ color: t.muted, fontSize: 12 }}>
              {[e.sugar != null && `Sugar ${fmt(e.sugar)} g`, e.fiber != null && `Fibre ${fmt(e.fiber)} g`]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          ) : null}
          {e.ingredients ? (
            <Text style={{ color: t.muted, fontSize: 12 }}>Ingredients: {e.ingredients}</Text>
          ) : null}
          <Text style={{ color: t.muted, fontSize: 12 }}>
            {SOURCE[e.source].label} · logged{' '}
            {new Date(e.createdAt).toLocaleString(undefined, {
              day: 'numeric',
              month: 'short',
              hour: 'numeric',
              minute: '2-digit',
            })}
          </Text>
          <View style={styles.actions}>
            <Pressable onPress={() => onEdit(e)} style={[styles.action, { backgroundColor: t.accentSoft }]}>
              <Ionicons name="pencil" size={16} color={t.accent} />
              <Text style={{ color: t.accent, fontWeight: '700' }}>Edit</Text>
            </Pressable>
            <Pressable
              onPress={onDelete}
              accessibilityLabel={`Delete ${e.name}`}
              style={[styles.action, { backgroundColor: t.track }]}
            >
              <Ionicons name="trash-outline" size={16} color={t.danger} />
              <Text style={{ color: t.danger, fontWeight: '700' }}>Delete</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const fmt = (n: number) => String(Math.round(n * 10) / 10);

function Stat({ label, value, unit, sub, color }: { label: string; value: string; unit: string; sub?: string; color: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Text style={{ color, fontSize: 17, fontWeight: '800' }}>
        {value}
        <Text style={{ fontSize: 12, fontWeight: '600' }}> {unit}</Text>
      </Text>
      <Text style={{ color: t.muted, fontSize: 11 }}>
        {label}
        {sub ? ` · ${sub}` : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  details: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 10, marginBottom: 10 },
  statRow: { flexDirection: 'row' },
  split: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden' },
  actions: { flexDirection: 'row', gap: 10 },
  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
});
