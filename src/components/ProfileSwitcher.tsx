import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';
import { Button, Field } from './ui';

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '?';

/** Header chip showing whose diary is open; tap to switch person or add one. */
export function ProfileChip() {
  const t = useTheme();
  const { profiles, activeProfileId } = useStore();
  const [open, setOpen] = useState(false);
  const active = profiles.find((p) => p.id === activeProfileId);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Tracking ${active?.name ?? ''}. Switch person`}
        style={[styles.chip, { backgroundColor: t.accentSoft }]}
      >
        <View style={[styles.avatar, { backgroundColor: t.accent }]}>
          <Text style={styles.avatarText}>{initials(active?.name ?? '')}</Text>
        </View>
        <Text style={{ color: t.text, fontWeight: '700', maxWidth: 90 }} numberOfLines={1}>
          {active?.name}
        </Text>
        <Ionicons name="chevron-down" size={14} color={t.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        {open ? <SwitcherSheet onClose={() => setOpen(false)} /> : null}
      </Modal>
    </>
  );
}

function SwitcherSheet({ onClose }: { onClose: () => void }) {
  const t = useTheme();
  const { profiles, activeProfileId, switchProfile, addProfile } = useStore();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');

  return (
    <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { backgroundColor: t.card }]}>
        <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>Whose diary?</Text>
        {profiles.map((p) => {
          const isActive = p.id === activeProfileId;
          return (
            <Pressable
              key={p.id}
              onPress={() => {
                switchProfile(p.id);
                onClose();
              }}
              style={[styles.row, { borderTopColor: t.border }]}
            >
              <View style={[styles.avatarLg, { backgroundColor: isActive ? t.accent : t.track }]}>
                <Text style={[styles.avatarText, { color: isActive ? '#fff' : t.text }]}>{initials(p.name)}</Text>
              </View>
              <Text style={{ flex: 1, color: t.text, fontSize: 16, fontWeight: isActive ? '800' : '500' }}>{p.name}</Text>
              {isActive && <Ionicons name="checkmark" size={20} color={t.accent} />}
            </Pressable>
          );
        })}
        {adding ? (
          <View style={{ gap: 10, paddingTop: 8 }}>
            <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Rishabh" autoFocus />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button title="Cancel" variant="secondary" onPress={() => setAdding(false)} style={{ flex: 1 }} />
              <Button
                title="Add"
                disabled={!name.trim()}
                style={{ flex: 1 }}
                onPress={() => {
                  addProfile(name);
                  onClose();
                }}
              />
            </View>
          </View>
        ) : (
          <Pressable onPress={() => setAdding(true)} style={[styles.row, { borderTopColor: t.border }]}>
            <Ionicons name="person-add-outline" size={20} color={t.accent} />
            <Text style={{ color: t.accent, fontWeight: '700' }}>Add person</Text>
          </Pressable>
        )}
        <Text style={{ color: t.muted, fontSize: 12 }}>
          Each person has their own diary, workouts, targets and body stats. Foods and scanned products are shared.
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingLeft: 4, paddingRight: 8, borderRadius: 16, marginRight: 12 },
  avatar: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  avatarLg: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  backdrop: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { width: '100%', maxWidth: 440, alignSelf: 'center', borderRadius: 18, padding: 18, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
