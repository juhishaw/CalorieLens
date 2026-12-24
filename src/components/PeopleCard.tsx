import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { confirm } from '../lib/confirm';
import { OWNER_ID, useStore } from '../lib/store';
import { useTheme } from '../lib/theme';
import type { Profile } from '../lib/types';
import { initials } from './ProfileSwitcher';
import { Button, Card, Field } from './ui';

/** Rename or remove the people tracked on this phone. Adding/switching lives in the header chip. */
export function PeopleCard() {
  const t = useTheme();
  const { profiles, activeProfileId } = useStore();
  return (
    <Card style={{ gap: 4 }}>
      <Text style={[styles.title, { color: t.text }]}>People</Text>
      <Text style={{ color: t.muted, fontSize: 13, marginBottom: 4 }}>
        Switch or add people from the name at the top of any screen.
      </Text>
      {profiles.map((p) => (
        <PersonRow key={p.id} profile={p} active={p.id === activeProfileId} />
      ))}
    </Card>
  );
}

function PersonRow({ profile, active }: { profile: Profile; active: boolean }) {
  const t = useTheme();
  const { renameProfile, deleteProfile } = useStore();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.name);
  const isOwner = profile.id === OWNER_ID;

  if (editing) {
    return (
      <View style={[styles.row, { borderTopColor: t.border, flexDirection: 'column', alignItems: 'stretch' }]}>
        <Field value={name} onChangeText={setName} autoFocus />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title="Cancel" variant="secondary" onPress={() => { setName(profile.name); setEditing(false); }} style={{ flex: 1 }} />
          <Button
            title="Save"
            disabled={!name.trim()}
            style={{ flex: 1 }}
            onPress={() => {
              renameProfile(profile.id, name);
              setEditing(false);
            }}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.row, { borderTopColor: t.border }]}>
      <View style={[styles.avatar, { backgroundColor: active ? t.accent : t.track }]}>
        <Text style={{ color: active ? '#fff' : t.text, fontSize: 12, fontWeight: '800' }}>{initials(profile.name)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontWeight: active ? '800' : '500' }}>{profile.name}</Text>
        <Text style={{ color: t.muted, fontSize: 12 }}>
          {[active && 'Open now', isOwner && 'Phone owner · Apple Health'].filter(Boolean).join(' · ') || ' '}
        </Text>
      </View>
      <Pressable hitSlop={10} accessibilityLabel={`Rename ${profile.name}`} onPress={() => setEditing(true)}>
        <Ionicons name="pencil" size={18} color={t.accent} />
      </Pressable>
      {!isOwner && (
        <Pressable
          hitSlop={10}
          accessibilityLabel={`Remove ${profile.name}`}
          onPress={async () => {
            if (
              await confirm(
                `Remove ${profile.name}?`,
                `This deletes ${profile.name}'s diary, workouts and targets from this phone. It cannot be undone.`,
                'Remove',
              )
            ) {
              deleteProfile(profile.id);
            }
          }}
        >
          <Ionicons name="trash-outline" size={18} color={t.danger} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
  avatar: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
