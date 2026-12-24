import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { IS_PUBLIC } from '../lib/edition';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';
import { Button, Card } from './ui';

/** First-run guide for the public app; disappears once anything is logged. */
export function WelcomeCard() {
  const t = useTheme();
  const { entries, settings } = useStore();
  if (!IS_PUBLIC || entries.length > 0) return null;
  const steps = [
    'Tap “Me” at the top right to add your name (or add family members).',
    'Open Body to enter height, weight and age, then tap “Use these targets”.',
    'Log food from Add (search, barcode or manual), or get meal ideas in Plan.',
  ];
  return (
    <Card style={{ gap: 10 }}>
      <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>Welcome to CalorieLens</Text>
      {steps.map((s, i) => (
        <View key={s} style={{ flexDirection: 'row', gap: 8 }}>
          <Text style={{ color: t.accent, fontWeight: '800' }}>{i + 1}.</Text>
          <Text style={{ color: t.text, flex: 1 }}>{s}</Text>
        </View>
      ))}
      <Text style={{ color: t.muted, fontSize: 12 }}>
        Tip: in your phone&apos;s browser menu choose “Add to Home Screen” to use it like an app.
      </Text>
      {!settings.proteinTarget && <Button title="Set my targets" onPress={() => router.navigate('/body')} />}
    </Card>
  );
}
