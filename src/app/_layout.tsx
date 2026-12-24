import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileChip } from '../components/ProfileSwitcher';
import { StoreProvider } from '../lib/store';
import { CONTENT_MAX, useTheme } from '../lib/theme';

export default function RootLayout() {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // On tablets and desktop browsers, line the header and tab bar up with the centered content column.
  const side = Math.max(0, (width - CONTENT_MAX) / 2);
  return (
    <StoreProvider>
      <StatusBar style="auto" />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: t.accent,
          tabBarInactiveTintColor: t.muted,
          tabBarLabelPosition: 'below-icon',
          tabBarStyle: {
            backgroundColor: t.card,
            borderTopColor: t.border,
            paddingHorizontal: side,
            // The default bar is too short on web and clips the labels.
            ...(Platform.OS === 'web' ? { height: 60 + insets.bottom } : {}),
          },
          headerTitleContainerStyle: side ? { paddingLeft: side } : undefined,
          headerRightContainerStyle: side ? { paddingRight: side } : undefined,
          headerStyle: { backgroundColor: t.bg },
          headerShadowVisible: false,
          headerTintColor: t.text,
          headerTitleStyle: { fontWeight: '800' },
          sceneStyle: { backgroundColor: t.bg },
          headerRight: () => <ProfileChip />,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'CalorieLens',
            tabBarLabel: 'Diary',
            tabBarIcon: ({ color, size }) => <Ionicons name="book-outline" color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="week"
          options={{
            title: 'This Week',
            tabBarLabel: 'Week',
            tabBarIcon: ({ color, size }) => <Ionicons name="stats-chart-outline" color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="plan"
          options={{
            title: 'Meal Ideas',
            tabBarLabel: 'Plan',
            tabBarIcon: ({ color, size }) => <Ionicons name="restaurant-outline" color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="add"
          options={{
            title: 'Add Food',
            tabBarLabel: 'Add',
            tabBarIcon: ({ color, size }) => <Ionicons name="add-circle" color={color} size={size + 4} />,
          }}
        />
        <Tabs.Screen
          name="body"
          options={{
            title: 'Body & BMI',
            tabBarLabel: 'Body',
            tabBarIcon: ({ color, size }) => <Ionicons name="body-outline" color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            tabBarIcon: ({ color, size }) => <Ionicons name="settings-outline" color={color} size={size} />,
          }}
        />
      </Tabs>
    </StoreProvider>
  );
}
