import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'anthropic_api_key';

// SecureStore (Keychain / Keystore) on device; web has no secure store, so fall back.
export async function getApiKey(): Promise<string | null> {
  if (Platform.OS === 'web') return AsyncStorage.getItem(KEY);
  return SecureStore.getItemAsync(KEY);
}

export async function setApiKey(value: string): Promise<void> {
  const v = value.trim();
  if (Platform.OS === 'web') {
    return v ? AsyncStorage.setItem(KEY, v) : AsyncStorage.removeItem(KEY);
  }
  return v ? SecureStore.setItemAsync(KEY, v) : SecureStore.deleteItemAsync(KEY);
}
