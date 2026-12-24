import { useColorScheme } from 'react-native';

const light = {
  bg: '#F6F7F4',
  card: '#FFFFFF',
  text: '#16201A',
  muted: '#6B7570',
  border: '#E3E6E1',
  accent: '#1F9D63',
  accentSoft: '#DDF3E8',
  danger: '#D6453D',
  track: '#E8ECE7',
  protein: '#3B82F6',
  carbs: '#F59E0B',
  fat: '#E0569B',
};

const dark: typeof light = {
  bg: '#0F1412',
  card: '#18201C',
  text: '#EEF2EF',
  muted: '#93A099',
  border: '#27312C',
  accent: '#3CC484',
  accentSoft: '#1D3A2C',
  danger: '#F06A62',
  track: '#25302A',
  protein: '#60A5FA',
  carbs: '#FBBF24',
  fat: '#F472B6',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

/** Widest the app's content gets on tablets and desktop browsers; it stays centered beyond this. */
export const CONTENT_MAX = 640;
/** Spread into a screen's content style (or a sheet's) to center it at CONTENT_MAX on wide screens. */
export const centered = { width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center' } as const;
