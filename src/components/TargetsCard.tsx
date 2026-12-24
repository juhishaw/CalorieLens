import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useStore } from '../lib/store';
import { ACTIVITY, computeTargets, GOAL, kcalFromMacros, type Activity, type Goal, type Sex } from '../lib/targets';
import { useTheme } from '../lib/theme';
import { Button, Card, Field, Segmented } from './ui';

/** Calculates daily calorie + macro targets and applies them to the diary. */
export function TargetsCard({ heightCm, weightKg }: { heightCm: number | null; weightKg: number | null }) {
  const t = useTheme();
  const { settings, updateSettings } = useStore();
  const [sex, setSex] = useState<Sex>(settings.sex ?? 'female');
  const [age, setAge] = useState(settings.age ? String(settings.age) : '');
  const [activity, setActivity] = useState<Activity>(settings.activity ?? 'light');
  const [goal, setGoal] = useState<Goal>(settings.goal ?? 'maintain');
  const [bodyFat, setBodyFat] = useState(settings.bodyFatPct ? String(settings.bodyFatPct) : '');

  // Follow saved inputs if they load or change after mount (e.g. a one-time settings import).
  const savedKey = `${settings.sex}|${settings.age}|${settings.activity}|${settings.goal}|${settings.bodyFatPct}`;
  const [seen, setSeen] = useState(savedKey);
  if (savedKey !== seen) {
    setSeen(savedKey);
    if (settings.sex) setSex(settings.sex);
    if (settings.age) setAge(String(settings.age));
    if (settings.activity) setActivity(settings.activity);
    if (settings.goal) setGoal(settings.goal);
    if (settings.bodyFatPct) setBodyFat(String(settings.bodyFatPct));
  }

  const ageNum = parseInt(age, 10);
  const validAge = ageNum >= 15 && ageNum <= 100;
  const bf = parseFloat(bodyFat.replace(',', '.'));
  const bodyFatPct = bf >= 3 && bf <= 60 ? Math.round(bf * 10) / 10 : undefined;
  const result =
    heightCm && weightKg && validAge
      ? computeTargets({ sex, age: ageNum, heightCm, weightKg, activity, goal, bodyFatPct })
      : null;

  const applied =
    !!result &&
    settings.dailyGoal === result.calories &&
    settings.proteinTarget === result.protein &&
    settings.carbsTarget === result.carbs &&
    settings.fatTarget === result.fat &&
    settings.bodyFatPct === bodyFatPct;

  const apply = () => {
    if (!result || !heightCm || !weightKg) return;
    updateSettings({
      sex,
      age: ageNum,
      activity,
      goal,
      bodyFatPct,
      heightCm,
      weightKg,
      dailyGoal: result.calories,
      proteinTarget: result.protein,
      carbsTarget: result.carbs,
      fatTarget: result.fat,
    });
  };

  return (
    <Card style={{ gap: 12 }}>
      <Text style={[styles.title, { color: t.text }]}>Daily targets</Text>
      <Text style={{ color: t.muted, fontSize: 13 }}>
        How much you need depends on your body, activity and goal.
      </Text>

      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
        <View style={{ flex: 1.3, gap: 6 }}>
          <Text style={[styles.label, { color: t.muted }]}>Sex</Text>
          <Segmented
            options={[
              { key: 'female', label: 'Female' },
              { key: 'male', label: 'Male' },
            ]}
            value={sex}
            onChange={setSex}
          />
        </View>
        <Field label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" placeholder="yrs" style={{ flex: 1 }} />
      </View>
      <Field
        label="Body fat % (optional)"
        value={bodyFat}
        onChangeText={setBodyFat}
        keyboardType="decimal-pad"
        placeholder="e.g. 28"
      />
      <Text style={{ color: t.muted, fontSize: 12 }}>
        Body fat % (from a smart scale, DEXA or gym InBody test) makes the resting-burn estimate more accurate. Leave
        empty if you don&apos;t know it.
      </Text>

      <Text style={[styles.label, { color: t.muted }]}>Activity</Text>
      <Segmented
        options={(Object.keys(ACTIVITY) as Activity[]).map((k) => ({ key: k, label: ACTIVITY[k].label }))}
        value={activity}
        onChange={setActivity}
      />
      <Text style={{ color: t.muted, fontSize: 12 }}>
        {ACTIVITY[activity].detail}. If you log steps and workouts and eat those calories back, choose Desk so activity
        isn&apos;t counted twice.
      </Text>

      <Text style={[styles.label, { color: t.muted }]}>Goal</Text>
      <Segmented
        options={(Object.keys(GOAL) as Goal[]).map((k) => ({ key: k, label: GOAL[k].label }))}
        value={goal}
        onChange={setGoal}
      />
      <Text style={{ color: t.muted, fontSize: 12 }}>{GOAL[goal].detail}</Text>

      {!heightCm || !weightKg ? (
        <Text style={{ color: t.muted, fontSize: 13 }}>Enter your height and weight above first.</Text>
      ) : !validAge ? (
        <Text style={{ color: t.muted, fontSize: 13 }}>Enter your age (15–100).</Text>
      ) : result ? (
        <>
          <View style={[styles.resultBox, { backgroundColor: t.bg, borderColor: t.border }]}>
            <View style={{ alignItems: 'center' }}>
              <Text style={[styles.kcal, { color: t.accent }]}>{result.calories}</Text>
              <Text style={{ color: t.muted, fontSize: 12 }}>kcal / day</Text>
            </View>
            <View style={styles.macros}>
              <Macro label="Protein" grams={result.protein} color={t.protein} />
              <Macro label="Carbs" grams={result.carbs} color={t.carbs} />
              <Macro label="Fat" grams={result.fat} color={t.fat} />
            </View>
            <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>
              Resting burn (BMR) {result.bmr}{bodyFatPct ? ' (from lean mass)' : ''} · maintenance {result.maintenance} kcal
            </Text>
          </View>
          <Button
            title={applied ? 'Targets in use ✓' : 'Use these targets'}
            variant={applied ? 'secondary' : 'primary'}
            disabled={applied}
            onPress={apply}
          />
        </>
      ) : null}
    </Card>
  );
}

/** The targets the diary tracks, editable directly (e.g. numbers from a coach or nutritionist). */
export function CustomTargetsCard() {
  const t = useTheme();
  const { settings, updateSettings } = useStore();
  const str = (n?: number) => (n ? String(n) : '');
  const [kcal, setKcal] = useState(str(settings.dailyGoal));
  const [protein, setProtein] = useState(str(settings.proteinTarget));
  const [carbs, setCarbs] = useState(str(settings.carbsTarget));
  const [fat, setFat] = useState(str(settings.fatTarget));

  // Refresh the fields when targets change elsewhere (calculator, one-time import).
  const savedKey = `${settings.dailyGoal}|${settings.proteinTarget}|${settings.carbsTarget}|${settings.fatTarget}`;
  const [seen, setSeen] = useState(savedKey);
  if (savedKey !== seen) {
    setSeen(savedKey);
    setKcal(str(settings.dailyGoal));
    setProtein(str(settings.proteinTarget));
    setCarbs(str(settings.carbsTarget));
    setFat(str(settings.fatTarget));
  }

  const n = (s: string) => {
    const v = parseInt(s, 10);
    return Number.isFinite(v) && v >= 0 ? v : NaN;
  };
  const k = n(kcal);
  const p = n(protein);
  const c = n(carbs);
  const f = n(fat);
  const valid = k >= 800 && k <= 6000 && [p, c, f].every((v) => v >= 0 && v <= 1000);
  const implied = valid ? kcalFromMacros(p, c, f) : 0;
  const mismatch = valid && Math.abs(implied - k) / k > 0.05;
  const dirty = valid && `${k}|${p}|${c}|${f}` !== savedKey;
  const fillCarbs = () => setCarbs(String(Math.max(0, Math.round((k - p * 4 - f * 9) / 4))));

  return (
    <Card style={{ gap: 12 }}>
      <Text style={[styles.title, { color: t.text }]}>My targets</Text>
      <Text style={{ color: t.muted, fontSize: 13 }}>
        What the diary tracks each day. Set them from the calculator above or type your own.
        {settings.goal === 'recomp' ? ' Goal: body recomposition.' : ''}
      </Text>
      <Field label="Calories (kcal)" value={kcal} onChangeText={setKcal} keyboardType="number-pad" placeholder="e.g. 1950" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Field label="Protein g" value={protein} onChangeText={setProtein} keyboardType="number-pad" style={{ flex: 1 }} />
        <Field label="Carbs g" value={carbs} onChangeText={setCarbs} keyboardType="number-pad" style={{ flex: 1 }} />
        <Field label="Fat g" value={fat} onChangeText={setFat} keyboardType="number-pad" style={{ flex: 1 }} />
      </View>
      {mismatch ? (
        <View style={{ gap: 6 }}>
          <Text style={{ color: t.carbs, fontSize: 13 }}>
            These macros add up to {implied} kcal, not {k}. (Protein & carbs = 4 kcal/g, fat = 9 kcal/g.)
          </Text>
          <Button title="Adjust carbs to match calories" variant="secondary" onPress={fillCarbs} />
        </View>
      ) : null}
      <Button
        title={dirty ? 'Save my targets' : 'Saved ✓'}
        disabled={!dirty}
        onPress={() => updateSettings({ dailyGoal: k, proteinTarget: p, carbsTarget: c, fatTarget: f })}
      />
    </Card>
  );
}

function Macro({ label, grams, color }: { label: string; grams: number; color: string }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ color, fontSize: 20, fontWeight: '800' }}>{grams} g</Text>
      <Text style={{ color: t.muted, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: '800' },
  label: { fontSize: 13, fontWeight: '600' },
  resultBox: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 12 },
  kcal: { fontSize: 34, fontWeight: '800' },
  macros: { flexDirection: 'row' },
});
