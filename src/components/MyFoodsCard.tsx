import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { confirm } from '../lib/confirm';
import { customFoodToFood } from '../lib/foods';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';
import { Card } from './ui';

/** Foods the user added themselves (Manual or barcode scans), with a way to delete them. */
export function MyFoodsCard() {
  const t = useTheme();
  const { customFoods, removeCustomFood } = useStore();

  return (
    <Card style={{ gap: 6 }}>
      <Text style={[styles.title, { color: t.text }]}>My foods</Text>
      <Text style={{ color: t.muted, fontSize: 13, paddingBottom: 4 }}>
        {customFoods.length
          ? 'Foods you added or scanned. They appear in Search; shared by everyone on this device.'
          : 'Nothing yet. Foods you add in Add → Manual (or scan) are saved here and appear in Search.'}
      </Text>
      {customFoods.map((c) => {
        const f = customFoodToFood(c);
        return (
          <View key={c.barcode} style={[styles.row, { borderTopColor: t.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontWeight: '600' }}>{f.name}</Text>
              <Text style={{ color: t.muted, fontSize: 12 }}>
                {f.serving} · {f.calories} kcal · {f.category}
              </Text>
            </View>
            <Pressable
              hitSlop={10}
              accessibilityLabel={`Delete ${f.name}`}
              onPress={async () => {
                if (await confirm('Delete food?', `${f.name} will be removed from Search. Diary entries stay.`))
                  removeCustomFood(c.barcode);
              }}
            >
              <Ionicons name="trash-outline" size={18} color={t.danger} />
            </Pressable>
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
});
