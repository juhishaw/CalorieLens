import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { analyzeFoodPhoto, AnalyzeError, type DetectedFood } from '../../lib/analyze';
import { notify } from '../../lib/confirm';
import { getApiKey } from '../../lib/secrets';
import { useTheme } from '../../lib/theme';
import type { NewEntry } from '../../lib/types';
import { Button, Card, Field, MacroLine } from '../ui';
import { toNumber } from './ManualAdd';

const MAX_SIDE = 1024;

interface Photo {
  uri: string;
  base64: string;
}

interface Row extends DetectedFood {
  included: boolean;
  /** Editable calorie text; macros are scaled proportionally when it changes. */
  kcalText: string;
}

async function prepare(asset: ImagePicker.ImagePickerAsset): Promise<Photo> {
  // Downscale before upload: faster, cheaper, and plenty of detail for food recognition.
  const ctx = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > MAX_SIDE) {
    ctx.resize(asset.width >= asset.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const ref = await ctx.renderAsync();
  const out = await ref.saveAsync({ base64: true, compress: 0.7, format: SaveFormat.JPEG });
  if (!out.base64) throw new Error('Could not encode image');
  return { uri: out.uri, base64: out.base64 };
}

export function PhotoAdd({ onAdd }: { onAdd: (items: NewEntry[]) => void }) {
  const t = useTheme();
  const [apiKey, setApiKeyState] = useState<string | null | undefined>(undefined);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [hint, setHint] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [notes, setNotes] = useState('');

  // Re-read the key whenever the tab regains focus (it may have just been set in Settings).
  useFocusEffect(
    useCallback(() => {
      getApiKey().then(setApiKeyState);
    }, []),
  );

  const pick = async (fromCamera: boolean) => {
    setError(null);
    if (fromCamera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        notify('Camera access needed', 'Enable camera access for CalorieLens in system settings.');
        return;
      }
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9 };
    const res = fromCamera
      ? await ImagePicker.launchCameraAsync(opts)
      : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets[0]) return;
    try {
      setPhoto(await prepare(res.assets[0]));
      setRows(null);
      setNotes('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const analyze = async () => {
    if (!photo || !apiKey) return;
    setBusy(true);
    setError(null);
    try {
      const result = await analyzeFoodPhoto({ apiKey, base64Jpeg: photo.base64, hint });
      setRows(result.items.map((i) => ({ ...i, included: true, kcalText: String(i.calories) })));
      setNotes(result.notes);
    } catch (e) {
      setError(e instanceof AnalyzeError ? e.message : `Something went wrong: ${e instanceof Error ? e.message : e}`);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setPhoto(null);
    setRows(null);
    setHint('');
    setNotes('');
    setError(null);
  };

  const scaled = (r: Row): NewEntry => {
    const kcal = toNumber(r.kcalText);
    const f = r.calories > 0 ? kcal / r.calories : 1;
    const r1 = (n: number) => Math.round(n * f * 10) / 10;
    return {
      name: r.name,
      portion: r.portion,
      calories: Math.round(kcal),
      protein: r1(r.protein),
      carbs: r1(r.carbs),
      fat: r1(r.fat),
      source: 'photo',
    };
  };

  const selected = rows?.filter((r) => r.included) ?? [];
  const total = selected.reduce((s, r) => s + toNumber(r.kcalText), 0);

  if (apiKey === null) {
    return (
      <Card style={{ gap: 12, alignItems: 'center' }}>
        <Ionicons name="key-outline" size={32} color={t.muted} />
        <Text style={{ color: t.text, fontSize: 16, fontWeight: '700', textAlign: 'center' }}>
          Add your Anthropic API key to use photo analysis
        </Text>
        <Text style={{ color: t.muted, textAlign: 'center' }}>
          Photos are analyzed by Claude. Your key is stored only on this device.
        </Text>
        <Button title="Open Settings" onPress={() => router.navigate('/settings')} style={{ alignSelf: 'stretch' }} />
      </Card>
    );
  }

  if (!photo) {
    return (
      <Card style={{ gap: 12 }}>
        <View style={[styles.placeholder, { borderColor: t.border, backgroundColor: t.bg }]}>
          <Ionicons name="restaurant-outline" size={40} color={t.muted} />
          <Text style={{ color: t.muted, textAlign: 'center' }}>
            Snap your plate and Claude will estimate the calories for each item.
          </Text>
        </View>
        {Platform.OS !== 'web' && (
          <Button
            title="Take photo"
            onPress={() => pick(true)}
            icon={<Ionicons name="camera" size={20} color="#fff" />}
          />
        )}
        <Button
          title="Choose from library"
          variant="secondary"
          onPress={() => pick(false)}
          icon={<Ionicons name="images" size={20} color={t.accent} />}
        />
        {error ? <Text style={{ color: t.danger }}>{error}</Text> : null}
      </Card>
    );
  }

  return (
    <View style={{ gap: 14 }}>
      <Card style={{ gap: 12 }}>
        <Image source={{ uri: photo.uri }} style={styles.preview} resizeMode="cover" />
        {!rows && (
          <>
            <Field
              label="Add a note (optional)"
              placeholder="e.g. 2 rotis, dal cooked in ghee, half plate rice"
              value={hint}
              onChangeText={setHint}
              multiline
            />
            <Button
              title={busy ? 'Analyzing…' : 'Estimate calories'}
              onPress={analyze}
              loading={busy}
              disabled={!apiKey}
              icon={busy ? undefined : <Ionicons name="sparkles" size={18} color="#fff" />}
            />
          </>
        )}
        {error ? <Text style={{ color: t.danger }}>{error}</Text> : null}
        <Button title="Use a different photo" variant="secondary" onPress={reset} disabled={busy} />
      </Card>

      {rows && (
        <Card style={{ gap: 4 }}>
          <Text style={[styles.resultsTitle, { color: t.text }]}>Detected items</Text>
          {notes ? <Text style={{ color: t.muted, fontSize: 13, marginBottom: 6 }}>{notes}</Text> : null}
          {rows.length === 0 && (
            <Text style={{ color: t.muted, paddingVertical: 8 }}>
              No food found. Try another photo or add it manually.
            </Text>
          )}
          {rows.map((r, idx) => {
            const preview = scaled(r);
            return (
              <View key={idx} style={[styles.resultRow, { borderTopColor: t.border, opacity: r.included ? 1 : 0.45 }]}>
                <Pressable
                  hitSlop={8}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: r.included }}
                  onPress={() =>
                    setRows((prev) => prev!.map((x, i) => (i === idx ? { ...x, included: !x.included } : x)))
                  }
                >
                  <Ionicons
                    name={r.included ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={r.included ? t.accent : t.muted}
                  />
                </Pressable>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: t.text, fontWeight: '700', fontSize: 15 }}>{r.name}</Text>
                  <Text style={{ color: t.muted, fontSize: 12 }}>
                    {r.portion} · {r.confidence} confidence
                  </Text>
                  <MacroLine protein={preview.protein} carbs={preview.carbs} fat={preview.fat} />
                </View>
                <TextInput
                  value={r.kcalText}
                  onChangeText={(v) => setRows((prev) => prev!.map((x, i) => (i === idx ? { ...x, kcalText: v } : x)))}
                  keyboardType="number-pad"
                  accessibilityLabel={`Calories for ${r.name}`}
                  style={[styles.kcalInput, { color: t.text, borderColor: t.border, backgroundColor: t.bg }]}
                />
                <Text style={{ color: t.muted, fontSize: 12 }}>kcal</Text>
              </View>
            );
          })}
          <View style={[styles.totalRow, { borderTopColor: t.border }]}>
            <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>Total</Text>
            <Text style={{ color: t.accent, fontWeight: '800', fontSize: 18 }}>{Math.round(total)} kcal</Text>
          </View>
          <Button
            title={`Add ${selected.length} item${selected.length === 1 ? '' : 's'}`}
            disabled={selected.length === 0}
            onPress={() => {
              onAdd(selected.map(scaled));
              reset();
            }}
          />
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  preview: { width: '100%', aspectRatio: 4 / 3, borderRadius: 12 },
  resultsTitle: { fontSize: 17, fontWeight: '800' },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  kcalInput: {
    width: 64,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    textAlign: 'right',
    fontWeight: '700',
    fontSize: 15,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
