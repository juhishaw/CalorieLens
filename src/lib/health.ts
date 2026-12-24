import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

type HealthKit = typeof import('@kingstinct/react-native-healthkit');

/**
 * - `available`: iOS development/standalone build with HealthKit compiled in
 * - `expo-go`:   running inside Expo Go, which has no HealthKit module
 * - `unsupported`: Android / web
 */
export type HealthStatus = 'available' | 'expo-go' | 'unsupported';

let cached: HealthKit | null | undefined;

function load(): HealthKit | null {
  if (cached !== undefined) return cached;
  cached = null;
  if (Platform.OS !== 'ios' || Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    return cached;
  }
  try {
    // Loaded lazily: importing it where the native module is missing (Expo Go) would crash at startup.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const hk = require('@kingstinct/react-native-healthkit') as HealthKit;
    if (hk.isHealthDataAvailable()) cached = hk;
  } catch (err) {
    console.warn('HealthKit unavailable', err);
  }
  return cached;
}

export function healthStatus(): HealthStatus {
  if (Platform.OS !== 'ios') return 'unsupported';
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return 'expo-go';
  return load() ? 'available' : 'unsupported';
}

async function authorize(hk: HealthKit) {
  // One prompt for everything the Body screen uses.
  await hk.requestAuthorization({
    toRead: ['HKQuantityTypeIdentifierHeight', 'HKQuantityTypeIdentifierBodyMass'],
    toShare: ['HKQuantityTypeIdentifierBodyMass', 'HKQuantityTypeIdentifierBodyMassIndex'],
  });
}

export interface HealthBody {
  heightCm?: number;
  weightKg?: number;
  weightDate?: Date;
}

/** Latest height and weight from Apple Health (either may be missing or not shared). */
export async function readBodyFromHealth(): Promise<HealthBody> {
  const hk = load();
  if (!hk) throw new Error('Apple Health is not available in this build.');
  await authorize(hk);
  const [height, weight] = await Promise.all([
    hk.getMostRecentQuantitySample('HKQuantityTypeIdentifierHeight', 'cm'),
    hk.getMostRecentQuantitySample('HKQuantityTypeIdentifierBodyMass', 'kg'),
  ]);
  return {
    heightCm: height?.quantity,
    weightKg: weight?.quantity,
    weightDate: weight?.startDate,
  };
}

export async function saveBodyToHealth(weightKg: number, bmi: number): Promise<void> {
  const hk = load();
  if (!hk) return;
  await authorize(hk);
  const now = new Date();
  await hk.saveQuantitySample('HKQuantityTypeIdentifierBodyMass', 'kg', weightKg, now, now);
  await hk.saveQuantitySample('HKQuantityTypeIdentifierBodyMassIndex', 'count', Math.round(bmi * 10) / 10, now, now);
}
