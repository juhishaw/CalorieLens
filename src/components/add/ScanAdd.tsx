import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { isBarcode, lookupBarcode } from '../../lib/openfoodfacts';
import { useStore } from '../../lib/store';
import { useTheme } from '../../lib/theme';
import type { CustomFood, NewEntry } from '../../lib/types';
import { Button, Card, Field, MacroLine } from '../ui';
import { toNumber } from './ManualAdd';

type Phase =
  | { kind: 'scan' }
  | { kind: 'loading'; code: string }
  | { kind: 'found'; food: CustomFood; saved: boolean }
  | { kind: 'notfound'; code: string }
  | { kind: 'error'; code: string; message: string };

const round1 = (n: number) => Math.round(n * 10) / 10;

export function ScanAdd({ onAdd }: { onAdd: (items: NewEntry[]) => void }) {
  const t = useTheme();
  const { customFoods, saveCustomFood } = useStore();
  const [phase, setPhase] = useState<Phase>({ kind: 'scan' });
  const [typed, setTyped] = useState('');
  const busy = useRef(false);

  const lookup = async (raw: string) => {
    const code = raw.trim();
    if (busy.current || !isBarcode(code)) return;
    busy.current = true;
    // Products scanned before are instant and work offline.
    const known = customFoods.find((c) => c.barcode === code);
    if (known) {
      setPhase({ kind: 'found', food: known, saved: true });
      busy.current = false;
      return;
    }
    setPhase({ kind: 'loading', code });
    try {
      const food = await lookupBarcode(code);
      setPhase(food ? { kind: 'found', food, saved: false } : { kind: 'notfound', code });
    } catch (e) {
      setPhase({ kind: 'error', code, message: e instanceof Error ? e.message : String(e) });
    } finally {
      busy.current = false;
    }
  };

  const reset = () => {
    setTyped('');
    setPhase({ kind: 'scan' });
  };

  if (phase.kind === 'found') {
    return (
      <Portion
        food={phase.food}
        onAdd={(entry) => {
          if (!phase.saved) saveCustomFood(phase.food);
          onAdd([entry]);
        }}
        onCancel={reset}
      />
    );
  }

  if (phase.kind === 'notfound') {
    return (
      <LabelForm
        barcode={phase.code}
        onSave={(food) => {
          saveCustomFood(food);
          setPhase({ kind: 'found', food, saved: true });
        }}
        onCancel={reset}
      />
    );
  }

  return (
    <View style={{ gap: 12 }}>
      {phase.kind === 'loading' ? (
        <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 28 }}>
          <ActivityIndicator color={t.accent} />
          <Text style={{ color: t.muted }}>Looking up {phase.code}…</Text>
        </Card>
      ) : (
        <Scanner onCode={lookup} />
      )}

      {phase.kind === 'error' && (
        <Card style={{ gap: 8 }}>
          <Text style={{ color: t.danger }}>Lookup failed: {phase.message}</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Try again" variant="secondary" onPress={() => lookup(phase.code)} style={{ flex: 1 }} />
            <Button title="Enter label" variant="secondary" onPress={() => setPhase({ kind: 'notfound', code: phase.code })} style={{ flex: 1 }} />
          </View>
        </Card>
      )}

      <Card style={{ gap: 10 }}>
        <Text style={{ color: t.muted, fontSize: 13 }}>Or type the number under the barcode</Text>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Field
            value={typed}
            onChangeText={(v) => setTyped(v.replace(/\D/g, ''))}
            keyboardType="number-pad"
            placeholder="e.g. 8906059910005"
            style={{ flex: 1 }}
          />
          <Button title="Look up" onPress={() => lookup(typed)} disabled={!isBarcode(typed) || phase.kind === 'loading'} />
        </View>
      </Card>

      {customFoods.length > 0 && (
        <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>
          {customFoods.length} scanned product{customFoods.length === 1 ? '' : 's'} saved — they also appear in Search.
        </Text>
      )}
    </View>
  );
}

function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const t = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const last = useRef<{ code: string; at: number } | null>(null);

  if (Platform.OS === 'web') {
    return (
      <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 24 }}>
        <Ionicons name="barcode-outline" size={36} color={t.muted} />
        <Text style={{ color: t.muted, textAlign: 'center' }}>Camera scanning works in the phone app.</Text>
      </Card>
    );
  }
  if (!permission) return null;
  if (!permission.granted) {
    return (
      <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
        <Ionicons name="barcode-outline" size={36} color={t.muted} />
        <Text style={{ color: t.text, textAlign: 'center' }}>Allow camera access to scan barcodes.</Text>
        <Button title="Allow camera" onPress={requestPermission} />
      </Card>
    );
  }

  const handle = ({ data }: BarcodeScanningResult) => {
    // The camera fires many times per second; ignore repeats of the same code.
    const now = Date.now();
    if (last.current && last.current.code === data && now - last.current.at < 3000) return;
    last.current = { code: data, at: now };
    onCode(data);
  };

  return (
    <View style={styles.cameraWrap}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
        onBarcodeScanned={handle}
      />
      <View style={[styles.frame, { borderColor: '#fff' }]} pointerEvents="none" />
      <Text style={styles.hint}>Point at the barcode on the pack</Text>
    </View>
  );
}

/** Choose how much was eaten; values come from the per-100 g label. */
function Portion({ food, onAdd, onCancel }: { food: CustomFood; onAdd: (e: NewEntry) => void; onCancel: () => void }) {
  const t = useTheme();
  const [grams, setGrams] = useState(String(food.servingG ?? 100));
  const g = toNumber(grams);
  const f = g / 100;
  const entry: NewEntry = {
    name: food.brand ? `${food.name} (${food.brand})` : food.name,
    portion: `${g} g`,
    calories: Math.round(food.per100.calories * f),
    protein: round1(food.per100.protein * f),
    carbs: round1(food.per100.carbs * f),
    fat: round1(food.per100.fat * f),
    source: 'barcode',
  };
  const chips = [...new Set([food.servingG, 25, 50, 100].filter((x): x is number => !!x && x > 0))];

  return (
    <Card style={{ gap: 14 }}>
      <View>
        <Text style={{ color: t.text, fontSize: 20, fontWeight: '800' }}>{food.name}</Text>
        {food.brand ? <Text style={{ color: t.muted }}>{food.brand}</Text> : null}
        <Text style={{ color: t.muted, fontSize: 12, marginTop: 4 }}>
          Per 100 g: {food.per100.calories} kcal · P {food.per100.protein} g · C {food.per100.carbs} g · F {food.per100.fat} g
          {food.source === 'openfoodfacts' ? ' (Open Food Facts)' : ' (your label)'}
        </Text>
      </View>
      <Field label="How much did you eat? (g)" value={grams} onChangeText={setGrams} keyboardType="decimal-pad" />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {chips.map((c) => (
          <Pressable key={c} onPress={() => setGrams(String(c))} style={[styles.chip, { backgroundColor: t.accentSoft }]}>
            <Text style={{ color: t.accent, fontWeight: '700' }}>
              {c} g{c === food.servingG ? ' · serving' : ''}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Text style={{ color: t.accent, fontSize: 26, fontWeight: '800' }}>{entry.calories} kcal</Text>
        <MacroLine protein={entry.protein} carbs={entry.carbs} fat={entry.fat} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="Scan another" variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
        <Button title="Add to diary" onPress={() => onAdd(entry)} disabled={!(g > 0)} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}

/** Product not in Open Food Facts: enter the pack's per-100 g label once; it's saved for next time. */
function LabelForm({ barcode, onSave, onCancel }: { barcode: string; onSave: (f: CustomFood) => void; onCancel: () => void }) {
  const t = useTheme();
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [kcal, setKcal] = useState('');
  const [p, setP] = useState('');
  const [c, setC] = useState('');
  const [f, setF] = useState('');
  const [serving, setServing] = useState('');
  const valid = name.trim().length > 0 && toNumber(kcal) > 0;

  return (
    <Card style={{ gap: 12 }}>
      <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>Not found — enter the label once</Text>
      <Text style={{ color: t.muted, fontSize: 13 }}>
        Barcode {barcode}. Copy the per 100 g column from the pack; next time this barcode fills in by itself.
      </Text>
      <Field label="Product name *" value={name} onChangeText={setName} />
      <Field label="Brand" value={brand} onChangeText={setBrand} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Field label="kcal / 100 g *" value={kcal} onChangeText={setKcal} keyboardType="decimal-pad" style={{ flex: 1 }} />
        <Field label="Serving g" value={serving} onChangeText={setServing} keyboardType="decimal-pad" placeholder="opt." style={{ flex: 1 }} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Field label="Protein" value={p} onChangeText={setP} keyboardType="decimal-pad" style={{ flex: 1 }} />
        <Field label="Carbs" value={c} onChangeText={setC} keyboardType="decimal-pad" style={{ flex: 1 }} />
        <Field label="Fat" value={f} onChangeText={setF} keyboardType="decimal-pad" style={{ flex: 1 }} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="Cancel" variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
        <Button
          title="Save product"
          disabled={!valid}
          style={{ flex: 1 }}
          onPress={() =>
            onSave({
              barcode,
              name: name.trim(),
              brand: brand.trim() || undefined,
              per100: { calories: Math.round(toNumber(kcal)), protein: toNumber(p), carbs: toNumber(c), fat: toNumber(f) },
              servingG: toNumber(serving) || undefined,
              source: 'manual',
              createdAt: Date.now(),
            })
          }
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  cameraWrap: { height: 260, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  frame: { width: '80%', height: 110, borderWidth: 2, borderRadius: 12, opacity: 0.85 },
  hint: { position: 'absolute', bottom: 12, color: '#fff', fontWeight: '600' },
  chip: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10 },
});
