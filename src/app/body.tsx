import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { CustomTargetsCard, TargetsCard } from '../components/TargetsCard';
import { Button, Card, Field, Segmented } from '../components/ui';
import { WeightTrend } from '../components/WeightTrend';
import {
  asianIndianCategory,
  cmToFtIn,
  computeBmi,
  ftInToCm,
  weightRange,
  whoCategory,
  type BmiBand,
} from '../lib/bmi';
import { notify } from '../lib/confirm';
import { healthStatus, readBodyFromHealth, saveBodyToHealth } from '../lib/health';
import { OWNER_ID, useStore } from '../lib/store';
import { centered, useTheme, type Theme } from '../lib/theme';

const nowMs = () => Date.now();
const GAUGE_MIN = 15;
const GAUGE_MAX = 35;
const fmt1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
const toNum = (s: string) => {
  const n = parseFloat(s.replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};

function bandColor(t: Theme, band: BmiBand) {
  return band === 'under' ? t.protein : band === 'normal' ? t.accent : band === 'over' ? t.carbs : t.danger;
}

export default function BodyScreen() {
  const { activeProfileId } = useStore();
  // Remount per person so no field keeps the previous person's numbers.
  return <BodyForPerson key={activeProfileId} />;
}

function BodyForPerson() {
  const t = useTheme();
  const { settings, updateSettings, activeProfileId, profiles } = useStore();
  const isOwner = activeProfileId === OWNER_ID;
  // Apple Health on this phone belongs to its owner, so sync only on the owner's profile.
  const status = isOwner ? healthStatus() : 'other-person';
  const ownerName = profiles.find((p) => p.id === OWNER_ID)?.name ?? 'the phone owner';
  const unit = settings.heightUnit ?? 'cm';

  const initialFtIn = settings.heightCm ? cmToFtIn(settings.heightCm) : null;
  const [cm, setCm] = useState(settings.heightCm ? String(Math.round(settings.heightCm)) : '');
  const [ft, setFt] = useState(initialFtIn ? String(initialFtIn[0]) : '');
  const [inch, setInch] = useState(initialFtIn ? String(initialFtIn[1]) : '');
  const [kg, setKg] = useState(settings.weightKg ? fmt1(settings.weightKg) : '');
  const [syncing, setSyncing] = useState(false);

  // Keep fields in sync when saved values load or change elsewhere (e.g. Health sync).
  const [seen, setSeen] = useState(`${settings.heightCm}|${settings.weightKg}`);
  const key = `${settings.heightCm}|${settings.weightKg}`;
  if (key !== seen) {
    setSeen(key);
    if (settings.heightCm) {
      setCm(String(Math.round(settings.heightCm)));
      const [f, i] = cmToFtIn(settings.heightCm);
      setFt(String(f));
      setInch(String(i));
    }
    if (settings.weightKg) setKg(fmt1(settings.weightKg));
  }

  const heightCm = unit === 'cm' ? toNum(cm) : ftInToCm(toNum(ft) || 0, toNum(inch) || 0);
  const weightKg = toNum(kg);
  const validHeight = heightCm >= 100 && heightCm <= 250;
  const validWeight = weightKg >= 25 && weightKg <= 300;
  const bmi = validHeight && validWeight ? computeBmi(heightCm, weightKg) : null;

  const who = bmi ? whoCategory(bmi) : null;
  const asian = bmi ? asianIndianCategory(bmi) : null;
  const [lo, hi] = validHeight ? weightRange(heightCm, 18.5, 22.9) : [0, 0];

  const dirty =
    validHeight &&
    validWeight &&
    (Math.abs(heightCm - (settings.heightCm ?? 0)) > 0.5 || Math.abs(weightKg - (settings.weightKg ?? 0)) > 0.05);

  const save = async () => {
    if (!bmi) return;
    updateSettings({ heightCm, weightKg, bodyUpdatedAt: nowMs(), bodySource: 'manual' });
    if (status === 'available') {
      try {
        await saveBodyToHealth(weightKg, bmi);
      } catch (e) {
        notify('Saved here, but not to Apple Health', e instanceof Error ? e.message : String(e));
      }
    }
  };

  const sync = async () => {
    setSyncing(true);
    try {
      const h = await readBodyFromHealth();
      if (!h.heightCm && !h.weightKg) {
        notify(
          'Nothing found in Apple Health',
          'Add your height and weight in the Health app, or check that CalorieLens is allowed to read them (Health → Profile → Apps).',
        );
        return;
      }
      updateSettings({
        ...(h.heightCm ? { heightCm: h.heightCm } : {}),
        ...(h.weightKg ? { weightKg: h.weightKg } : {}),
        bodyUpdatedAt: h.weightDate?.getTime() ?? nowMs(),
        bodySource: 'health',
      });
    } catch (e) {
      notify('Could not read Apple Health', e instanceof Error ? e.message : String(e));
    } finally {
      setSyncing(false);
    }
  };

  const markerPct = bmi ? Math.min(Math.max((bmi - GAUGE_MIN) / (GAUGE_MAX - GAUGE_MIN), 0), 1) : 0;
  const segments: { band: BmiBand; from: number; to: number }[] = [
    { band: 'under', from: GAUGE_MIN, to: 18.5 },
    { band: 'normal', from: 18.5, to: 23 },
    { band: 'over', from: 23, to: 25 },
    { band: 'obese', from: 25, to: GAUGE_MAX },
  ];

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Card style={{ alignItems: 'center', gap: 10 }}>
        <Text style={{ color: t.muted, fontWeight: '600' }}>Your BMI</Text>
        <Text style={[styles.bmi, { color: asian ? bandColor(t, asian.band) : t.muted }]}>{bmi ? fmt1(bmi) : '—'}</Text>
        {asian ? (
          <Text style={{ color: bandColor(t, asian.band), fontSize: 18, fontWeight: '800' }}>{asian.label}</Text>
        ) : (
          <Text style={{ color: t.muted }}>Enter your height and weight below</Text>
        )}

        <View style={styles.gaugeWrap}>
          <View style={styles.gauge}>
            {segments.map((s) => (
              <View
                key={s.band}
                style={{ flex: s.to - s.from, backgroundColor: bandColor(t, s.band), opacity: 0.85 }}
              />
            ))}
          </View>
          {bmi ? (
            <View style={[styles.marker, { left: `${markerPct * 100}%`, borderColor: t.card, backgroundColor: t.text }]} />
          ) : null}
          <View style={styles.gaugeLabels}>
            {[18.5, 23, 25].map((v) => (
              <Text
                key={v}
                style={[
                  styles.gaugeLabel,
                  { color: t.muted, left: `${((v - GAUGE_MIN) / (GAUGE_MAX - GAUGE_MIN)) * 100}%` },
                ]}
              >
                {v}
              </Text>
            ))}
          </View>
        </View>

        {bmi && who && asian ? (
          <View style={{ alignSelf: 'stretch', gap: 4, marginTop: 6 }}>
            <Text style={{ color: t.muted, fontSize: 13 }}>
              Using Asian-Indian cut-offs (healthy 18.5–22.9). WHO international: {who.label}.
            </Text>
            <Text style={{ color: t.muted, fontSize: 13 }}>
              Healthy weight for your height: {fmt1(lo)}–{fmt1(hi)} kg
            </Text>
          </View>
        ) : null}
      </Card>

      <Card style={{ gap: 12 }}>
        <View style={styles.rowBetween}>
          <Text style={[styles.title, { color: t.text }]}>Height</Text>
          <View style={{ width: 120 }}>
            <Segmented
              options={[
                { key: 'cm', label: 'cm' },
                { key: 'ft', label: 'ft/in' },
              ]}
              value={unit}
              onChange={(u) => {
                // Carry the current value across units before switching.
                if (u === 'ft' && validHeight) {
                  const [f, i] = cmToFtIn(heightCm);
                  setFt(String(f));
                  setInch(String(i));
                } else if (u === 'cm' && validHeight) {
                  setCm(String(Math.round(heightCm)));
                }
                updateSettings({ heightUnit: u });
              }}
            />
          </View>
        </View>
        {unit === 'cm' ? (
          <Field value={cm} onChangeText={setCm} keyboardType="decimal-pad" placeholder="e.g. 162" />
        ) : (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field value={ft} onChangeText={setFt} keyboardType="number-pad" placeholder="ft" style={{ flex: 1 }} />
            <Field value={inch} onChangeText={setInch} keyboardType="number-pad" placeholder="in" style={{ flex: 1 }} />
          </View>
        )}

        <Text style={[styles.title, { color: t.text }]}>Weight (kg)</Text>
        <Field value={kg} onChangeText={setKg} keyboardType="decimal-pad" placeholder="e.g. 58.5" />

        {(cm || ft || kg) && (!validHeight || !validWeight) ? (
          <Text style={{ color: t.danger, fontSize: 13 }}>
            {!validHeight ? 'Height should be between 100 and 250 cm. ' : ''}
            {!validWeight ? 'Weight should be between 25 and 300 kg.' : ''}
          </Text>
        ) : null}

        <Button title="Save" onPress={save} disabled={!dirty} />
        {settings.bodyUpdatedAt ? (
          <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>
            Last updated {new Date(settings.bodyUpdatedAt).toLocaleDateString()} ·{' '}
            {settings.bodySource === 'health' ? 'from Apple Health' : 'entered manually'}
          </Text>
        ) : null}
      </Card>

      <WeightTrend />

      <TargetsCard heightCm={validHeight ? heightCm : null} weightKg={validWeight ? weightKg : null} />
      <CustomTargetsCard />

      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="heart" size={20} color="#FF2D55" />
          <Text style={[styles.title, { color: t.text }]}>Apple Health</Text>
        </View>
        {status === 'available' ? (
          <>
            <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
              Pull your latest height and weight from Health. Weights you save here are also written back to Health,
              along with your BMI.
            </Text>
            <Button
              title={syncing ? 'Reading Health…' : 'Sync from Apple Health'}
              onPress={sync}
              loading={syncing}
              icon={syncing ? undefined : <Ionicons name="sync" size={18} color="#fff" />}
            />
          </>
        ) : (
          <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
            {status === 'other-person'
              ? `Apple Health on this phone is ${ownerName}'s, so it is only synced on ${ownerName}'s profile. BMI still works with the values you enter above.`
              : status === 'expo-go'
              ? 'Apple Health needs the installed CalorieLens app (a development build). It is not available inside Expo Go. BMI still works with the values you enter above.'
              : 'Apple Health is only available on iPhone. BMI still works with the values you enter above.'}
          </Text>
        )}
      </Card>

      <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center', paddingHorizontal: 12 }}>
        BMI is a screening number, not a diagnosis — it does not account for muscle, age or body shape.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { ...centered, padding: 16, gap: 14, paddingBottom: 40 },
  title: { fontSize: 17, fontWeight: '800' },
  bmi: { fontSize: 56, fontWeight: '800', fontVariant: ['tabular-nums'] },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  gaugeWrap: { alignSelf: 'stretch', marginTop: 8, paddingBottom: 18 },
  gauge: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden' },
  marker: {
    position: 'absolute',
    top: -5,
    width: 20,
    height: 20,
    marginLeft: -10,
    borderRadius: 10,
    borderWidth: 3,
  },
  gaugeLabels: { position: 'absolute', top: 14, left: 0, right: 0, height: 16 },
  gaugeLabel: { position: 'absolute', fontSize: 11, width: 30, marginLeft: -15, textAlign: 'center' },
});
