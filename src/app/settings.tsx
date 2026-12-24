import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Field } from '../components/ui';
import { confirm, notify } from '../lib/confirm';
import { getApiKey, setApiKey } from '../lib/secrets';
import { MyFoodsCard } from '../components/MyFoodsCard';
import { PeopleCard } from '../components/PeopleCard';
import { IS_PUBLIC } from '../lib/edition';
import { useStore } from '../lib/store';
import { centered, useTheme } from '../lib/theme';

export default function SettingsScreen() {
  const t = useTheme();
  const { settings, updateSettings, clearAll, entries, profiles, activeProfileId } = useStore();
  const personName = profiles.find((p) => p.id === activeProfileId)?.name ?? '';
  const [goal, setGoal] = useState(String(settings.dailyGoal));
  const [key, setKey] = useState('');
  const [hasKey, setHasKey] = useState(false);

  // Keep the field in sync if the saved goal loads (or changes) after mount.
  const [seenGoal, setSeenGoal] = useState(settings.dailyGoal);
  if (settings.dailyGoal !== seenGoal) {
    setSeenGoal(settings.dailyGoal);
    setGoal(String(settings.dailyGoal));
  }

  useEffect(() => {
    getApiKey().then((k) => setHasKey(!!k));
  }, []);

  const goalNum = parseInt(goal, 10);
  const goalValid = Number.isFinite(goalNum) && goalNum >= 500 && goalNum <= 10000;

  const saveKey = async () => {
    await setApiKey(key);
    setHasKey(!!key.trim());
    setKey('');
    notify(key.trim() ? 'API key saved' : 'API key removed');
  };

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Card style={{ gap: 12 }}>
        <Text style={[styles.title, { color: t.text }]}>Daily calorie goal</Text>
        <Field value={goal} onChangeText={setGoal} keyboardType="number-pad" placeholder="2000" />
        {!goalValid && <Text style={{ color: t.danger, fontSize: 13 }}>Enter a value between 500 and 10000.</Text>}
        <Button
          title="Save goal"
          disabled={!goalValid || goalNum === settings.dailyGoal}
          onPress={() => updateSettings({ dailyGoal: goalNum })}
        />
      </Card>

      {!IS_PUBLIC && (
      <Card style={{ gap: 12 }}>
        <Text style={[styles.title, { color: t.text }]}>Photo analysis</Text>
        <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
          Food photos are analyzed by Claude (Anthropic). Paste an API key from console.anthropic.com. It is kept in
          secure storage on this device and only sent to Anthropic.
        </Text>
        <View style={styles.statusRow}>
          <View style={[styles.dot, { backgroundColor: hasKey ? t.accent : t.muted }]} />
          <Text style={{ color: t.text }}>{hasKey ? 'Key saved' : 'No key set'}</Text>
        </View>
        <Field
          value={key}
          onChangeText={setKey}
          placeholder={hasKey ? 'Paste a new key to replace' : 'sk-ant-...'}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
        />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title="Save key" onPress={saveKey} disabled={!key.trim()} style={{ flex: 1 }} />
          {hasKey && (
            <Button
              title="Remove"
              variant="secondary"
              style={{ flex: 1 }}
              onPress={async () => {
                if (await confirm('Remove API key?', 'Photo analysis will stop working.', 'Remove')) {
                  await setApiKey('');
                  setHasKey(false);
                }
              }}
            />
          )}
        </View>
      </Card>
      )}

      <PeopleCard />
      <MyFoodsCard />

      <Card style={{ gap: 12 }}>
        <Text style={[styles.title, { color: t.text }]}>Data</Text>
        <Text style={{ color: t.muted, fontSize: 13 }}>
          {entries.length} entries in {personName}&apos;s diary on this device.
        </Text>
        <Button
          title={`Delete ${personName}'s entries`}
          variant="danger"
          disabled={entries.length === 0}
          onPress={async () => {
            if (await confirm(`Delete ${personName}'s entries?`, `This removes ${personName}'s food diary and workouts and cannot be undone.`)) {
              clearAll();
            }
          }}
        />
      </Card>

      {IS_PUBLIC && (
        <Card style={{ gap: 8 }}>
          <Text style={[styles.title, { color: t.text }]}>About your data</Text>
          <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
            Everything you log stays on this device, in this browser. There are no accounts and nothing is sent to a
            server, except barcode numbers you scan or type, which are looked up on Open Food Facts. Clearing this
            site&apos;s browser data deletes your diary.
          </Text>
          <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
            Calories and macros are estimates for general guidance, not medical or dietary advice.
          </Text>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { ...centered, padding: 16, gap: 14, paddingBottom: 40 },
  title: { fontSize: 17, fontWeight: '800' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
