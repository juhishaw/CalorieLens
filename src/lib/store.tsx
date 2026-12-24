import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { toDayKey } from './dates';
import { STEPS_TYPE } from './activity';
import { buildSeedEntries, mergeSleeps } from './imports';
import * as seeds from './seed';
import {
  DEFAULT_SETTINGS,
  type CustomFood,
  type Entry,
  type Meal,
  type NewEntry,
  type NewWorkout,
  type Profile,
  type Settings,
  type SleepLog,
  type Workout,
} from './types';

// One-time imports of the owner's own data (empty unless you add seed.local.ts — see seed.ts).
const { SEED_DAYS, ENTRY_FIXES, WORKOUT_SEEDS, SETTINGS_SEEDS, PROFILE_SEEDS, SLEEP_SEEDS } = seeds;

const ENTRIES_KEY = 'entries_v1';
const SETTINGS_KEY = 'settings_v1';
const WORKOUTS_KEY = 'workouts_v1';
const SLEEP_KEY = 'sleep_v1';
const CUSTOM_FOODS_KEY = 'custom_foods_v1';
const PROFILES_KEY = 'profiles_v1';
const ACTIVE_PROFILE_KEY = 'active_profile_v1';

/** The phone owner's profile. Its data keeps the original (unsuffixed) storage keys. */
export const OWNER_ID = 'default';
const DEFAULT_PROFILES: Profile[] = [{ id: OWNER_ID, name: seeds.OWNER_NAME, createdAt: 0 }];

/** Per-person storage key: the owner uses the original key, others get a suffix. */
const keyFor = (base: string, profileId: string) => (profileId === OWNER_ID ? base : `${base}:${profileId}`);

const parse = <T,>(raw: string | null | undefined, fallback: T): T => (raw ? (JSON.parse(raw) as T) : fallback);

interface StoreValue {
  ready: boolean;
  /** People tracked on this phone; diary, workouts and settings are per person. */
  profiles: Profile[];
  activeProfileId: string;
  switchProfile: (id: string) => void;
  addProfile: (name: string) => void;
  renameProfile: (id: string, name: string) => void;
  deleteProfile: (id: string) => void;
  entries: Entry[];
  workouts: Workout[];
  sleeps: SleepLog[];
  customFoods: CustomFood[];
  settings: Settings;
  selectedDate: string;
  setSelectedDate: (d: string) => void;
  addEntries: (items: NewEntry[], meal: Meal, date?: string) => void;
  removeEntry: (id: string) => void;
  updateEntry: (id: string, patch: Partial<Omit<Entry, 'id' | 'createdAt'>>) => void;
  addWorkout: (w: NewWorkout, date?: string) => void;
  removeWorkout: (id: string) => void;
  setSteps: (date: string, steps: number, activeKcal: number, distanceKm?: number) => void;
  /** Set the night's sleep for a date (one per date; replaces any earlier log). */
  setSleep: (date: string, log: Omit<SleepLog, 'id' | 'createdAt' | 'date'>) => void;
  removeSleep: (date: string) => void;
  /** Add or replace a scanned product (keyed by barcode). */
  saveCustomFood: (f: CustomFood) => void;
  removeCustomFood: (barcode: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  /** Delete the active person's diary entries and workouts. */
  clearAll: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

let idCounter = 0;
const newId = () => `${Date.now().toString(36)}-${(idCounter++).toString(36)}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [sleeps, setSleeps] = useState<SleepLog[]>([]);
  const [customFoods, setCustomFoods] = useState<CustomFood[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [selectedDate, setSelectedDate] = useState(toDayKey());
  const [profiles, setProfiles] = useState<Profile[]>(DEFAULT_PROFILES);
  // Whose data is currently in state; persistence writes to this person's keys.
  const [activeProfileId, setActiveProfileId] = useState(OWNER_ID);

  useEffect(() => {
    (async () => {
      try {
        const oneTime = [
          ...SEED_DAYS.map((d) => d.flag),
          ...ENTRY_FIXES.map((f) => f.flag),
          ...WORKOUT_SEEDS.map((w) => w.id),
          ...SETTINGS_SEEDS.map((d) => d.flag),
          ...PROFILE_SEEDS.map((d) => d.flag),
          ...SLEEP_SEEDS.map((d) => d.id),
        ];
        const rows = await AsyncStorage.multiGet([
          ENTRIES_KEY,
          SETTINGS_KEY,
          WORKOUTS_KEY,
          CUSTOM_FOODS_KEY,
          PROFILES_KEY,
          ACTIVE_PROFILE_KEY,
          ...oneTime,
        ]);
        const done = new Set(rows.slice(6).filter(([, v]) => v).map(([k]) => k));
        setCustomFoods(parse(rows[3][1], []));
        const applied: string[] = [];

        // One-time imports always belong to the owner (data dictated to Claude), whoever is active.
        // Entries: day imports, then label corrections.
        let loaded: Entry[] = parse(rows[0][1], []);
        const pending = SEED_DAYS.filter((d) => !done.has(d.flag));
        if (pending.length) {
          // A newer full import of a day replaces its earlier one (ids are `seed_<date>_<tag>-<i>`);
          // `append` imports only add.
          const replaced = pending.filter((d) => !d.append).map((d) => `seed_${d.date}_`);
          loaded = [
            ...loaded.filter((x) => !replaced.some((prefix) => x.id.startsWith(prefix))),
            ...pending.flatMap(buildSeedEntries),
          ];
          applied.push(...pending.map((d) => d.flag));
        }
        for (const fix of ENTRY_FIXES.filter((f) => !done.has(f.flag))) {
          loaded = loaded.map((x) =>
            x.name === fix.name && x.calories === fix.old.calories ? { ...x, ...fix.set } : x,
          );
          applied.push(fix.flag);
        }

        let loadedWorkouts: Workout[] = parse(rows[2][1], []);
        const newWorkouts = WORKOUT_SEEDS.filter((w) => !done.has(w.id));
        if (newWorkouts.length) {
          loadedWorkouts = [...loadedWorkouts.filter((w) => !newWorkouts.some((n) => n.id === w.id)), ...newWorkouts];
          applied.push(...newWorkouts.map((w) => w.id));
        }

        let loadedSettings: Settings = { ...DEFAULT_SETTINGS, ...parse(rows[1][1], {}) };
        for (const seed of SETTINGS_SEEDS.filter((d) => !done.has(d.flag))) {
          loadedSettings = { ...loadedSettings, ...seed.patch };
          applied.push(seed.flag);
        }

        // Save data and flags together so a one-time update is never applied twice.
        if (applied.length) {
          await AsyncStorage.multiSet([
            [ENTRIES_KEY, JSON.stringify(loaded)],
            [WORKOUTS_KEY, JSON.stringify(loadedWorkouts)],
            [SETTINGS_KEY, JSON.stringify(loadedSettings)],
            ...applied.map((k): [string, string] => [k, '1']),
          ]);
        }

        // Owner sleep imports.
        const newSleeps = SLEEP_SEEDS.filter((d) => !done.has(d.id));
        if (newSleeps.length) {
          const current = parse<SleepLog[]>(await AsyncStorage.getItem(SLEEP_KEY), []);
          await AsyncStorage.multiSet([
            [SLEEP_KEY, JSON.stringify(mergeSleeps(current, newSleeps))],
            ...newSleeps.map((d): [string, string] => [d.id, '1']),
          ]);
        }

        const savedProfiles = parse<Profile[]>(rows[4][1], DEFAULT_PROFILES);
        const active = savedProfiles.some((p) => p.id === rows[5][1]) ? rows[5][1]! : OWNER_ID;
        setProfiles(savedProfiles);

        // One-time data for other people, matched by name; waits until that person exists here.
        for (const seed of PROFILE_SEEDS.filter((d) => !done.has(d.flag))) {
          const person = savedProfiles.find(
            (p) => p.id !== OWNER_ID && p.name.trim().toLowerCase() === seed.profileName.toLowerCase(),
          );
          if (!person) continue;
          const data = await loadProfileData(person.id);
          const ids = new Set((seed.workouts ?? []).map((w) => w.id));
          const days = (seed.days ?? []).map((d) => ({ flag: `${seed.flag}_${d.date}`, date: d.date, items: d.items }));
          const dayPrefixes = days.map((d) => `${d.flag}-`);
          await AsyncStorage.multiSet([
            [keyFor(SETTINGS_KEY, person.id), JSON.stringify({ ...data.settings, ...seed.settings })],
            [keyFor(WORKOUTS_KEY, person.id), JSON.stringify([...data.workouts.filter((w) => !ids.has(w.id)), ...(seed.workouts ?? [])])],
            [
              keyFor(ENTRIES_KEY, person.id),
              JSON.stringify([
                ...data.entries.filter((e) => !dayPrefixes.some((p) => e.id.startsWith(p))),
                ...days.flatMap(buildSeedEntries),
              ]),
            ],
            [keyFor(SLEEP_KEY, person.id), JSON.stringify(mergeSleeps(data.sleeps, seed.sleeps ?? []))],
            [seed.flag, '1'],
          ]);
        }
        if (active === OWNER_ID) {
          setEntries(loaded);
          setWorkouts(loadedWorkouts);
          setSettings(loadedSettings);
          setSleeps(parse(await AsyncStorage.getItem(SLEEP_KEY), []));
        } else {
          const data = await loadProfileData(active);
          setEntries(data.entries);
          setWorkouts(data.workouts);
          setSettings(data.settings);
          setSleeps(data.sleeps);
        }
        setActiveProfileId(active);
      } catch (err) {
        console.warn('Failed to load saved data', err);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  // Persist after the initial load so we never overwrite saved data with the empty default.
  // While switching people `ready` is false, so one person's data is never written under another's keys.
  useEffect(() => {
    if (ready) AsyncStorage.setItem(keyFor(ENTRIES_KEY, activeProfileId), JSON.stringify(entries)).catch(console.warn);
  }, [entries, ready, activeProfileId]);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(keyFor(WORKOUTS_KEY, activeProfileId), JSON.stringify(workouts)).catch(console.warn);
  }, [workouts, ready, activeProfileId]);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(keyFor(SLEEP_KEY, activeProfileId), JSON.stringify(sleeps)).catch(console.warn);
  }, [sleeps, ready, activeProfileId]);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(CUSTOM_FOODS_KEY, JSON.stringify(customFoods)).catch(console.warn);
  }, [customFoods, ready]);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(keyFor(SETTINGS_KEY, activeProfileId), JSON.stringify(settings)).catch(console.warn);
  }, [settings, ready, activeProfileId]);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(PROFILES_KEY, JSON.stringify(profiles)).catch(console.warn);
  }, [profiles, ready]);

  const addEntries = useCallback(
    (items: NewEntry[], meal: Meal, date?: string) => {
      const now = Date.now();
      const day = date ?? selectedDate;
      setEntries((prev) => [
        ...prev,
        ...items.map((item, i) => ({ ...item, id: newId(), createdAt: now + i, date: day, meal })),
      ]);
    },
    [selectedDate],
  );

  const removeEntry = useCallback((id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const updateEntry = useCallback((id: string, patch: Partial<Omit<Entry, 'id' | 'createdAt'>>) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }, []);

  const addWorkout = useCallback(
    (w: NewWorkout, date?: string) => {
      setWorkouts((prev) => [...prev, { ...w, id: newId(), createdAt: Date.now(), date: date ?? selectedDate }]);
    },
    [selectedDate],
  );

  const removeWorkout = useCallback((id: string) => {
    setWorkouts((prev) => prev.filter((w) => w.id !== id));
  }, []);

  /** One steps log per day: replaces that day's steps (0 steps removes it). */
  const setSteps = useCallback((date: string, steps: number, activeKcal: number, distanceKm?: number) => {
    setWorkouts((prev) => {
      const rest = prev.filter((w) => !(w.date === date && w.type === STEPS_TYPE));
      if (steps <= 0) return rest;
      return [
        ...rest,
        { id: newId(), createdAt: Date.now(), date, type: STEPS_TYPE, durationMin: 0, steps, activeKcal, ...(distanceKm ? { distanceKm } : {}) },
      ];
    });
  }, []);

  const setSleep = useCallback((date: string, log: Omit<SleepLog, 'id' | 'createdAt' | 'date'>) => {
    setSleeps((prev) => mergeSleeps(prev, [{ ...log, id: newId(), date, createdAt: Date.now() }]));
  }, []);

  const removeSleep = useCallback((date: string) => {
    setSleeps((prev) => prev.filter((x) => x.date !== date));
  }, []);

  const saveCustomFood = useCallback((f: CustomFood) => {
    setCustomFoods((prev) => [f, ...prev.filter((x) => x.barcode !== f.barcode)]);
  }, []);

  const removeCustomFood = useCallback((barcode: string) => {
    setCustomFoods((prev) => prev.filter((x) => x.barcode !== barcode));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      // Keep a weigh-in history (one per day) whenever the weight actually changes.
      const kg = patch.weightKg;
      if (kg && (Math.abs(kg - (prev.weightKg ?? 0)) > 0.05 || !prev.weightLog?.length)) {
        const date = toDayKey();
        next.weightLog = [...(prev.weightLog ?? []).filter((w) => w.date !== date), { date, kg: Math.round(kg * 10) / 10 }]
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(-120);
      }
      return next;
    });
  }, []);

  const switchProfile = useCallback(
    async (id: string) => {
      if (id === activeProfileId) return;
      setReady(false);
      try {
        const data = await loadProfileData(id);
        await AsyncStorage.setItem(ACTIVE_PROFILE_KEY, id);
        setEntries(data.entries);
        setWorkouts(data.workouts);
        setSettings(data.settings);
        setSleeps(data.sleeps);
        setActiveProfileId(id);
        setSelectedDate(toDayKey());
      } catch (err) {
        console.warn('Failed to switch person', err);
      } finally {
        setReady(true);
      }
    },
    [activeProfileId],
  );

  const addProfile = useCallback(
    (name: string) => {
      const profile: Profile = { id: `p_${newId()}`, name: name.trim() || 'New person', createdAt: Date.now() };
      setProfiles((prev) => [...prev, profile]);
      switchProfile(profile.id);
    },
    [switchProfile],
  );

  const renameProfile = useCallback((id: string, name: string) => {
    const n = name.trim();
    if (n) setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, name: n } : p)));
  }, []);

  const deleteProfile = useCallback(
    async (id: string) => {
      if (id === OWNER_ID) return;
      if (id === activeProfileId) await switchProfile(OWNER_ID);
      setProfiles((prev) => prev.filter((p) => p.id !== id));
      await AsyncStorage.multiRemove([ENTRIES_KEY, WORKOUTS_KEY, SETTINGS_KEY, SLEEP_KEY].map((k) => keyFor(k, id)));
    },
    [activeProfileId, switchProfile],
  );

  const clearAll = useCallback(() => {
    setEntries([]);
    setWorkouts([]);
    setSleeps([]);
  }, []);

  const value = useMemo(
    () => ({
      ready,
      profiles,
      activeProfileId,
      switchProfile,
      addProfile,
      renameProfile,
      deleteProfile,
      entries,
      workouts,
      sleeps,
      customFoods,
      settings,
      selectedDate,
      setSelectedDate,
      addEntries,
      removeEntry,
      updateEntry,
      addWorkout,
      removeWorkout,
      setSteps,
      setSleep,
      removeSleep,
      saveCustomFood,
      removeCustomFood,
      updateSettings,
      clearAll,
    }),
    [
      ready,
      profiles,
      activeProfileId,
      switchProfile,
      addProfile,
      renameProfile,
      deleteProfile,
      entries,
      workouts,
      sleeps,
      customFoods,
      settings,
      selectedDate,
      addEntries,
      removeEntry,
      updateEntry,
      addWorkout,
      removeWorkout,
      setSteps,
      setSleep,
      removeSleep,
      saveCustomFood,
      removeCustomFood,
      updateSettings,
      clearAll,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

async function loadProfileData(
  id: string,
): Promise<{ entries: Entry[]; workouts: Workout[]; settings: Settings; sleeps: SleepLog[] }> {
  const [e, w, st, sl] = await AsyncStorage.multiGet(
    [ENTRIES_KEY, WORKOUTS_KEY, SETTINGS_KEY, SLEEP_KEY].map((k) => keyFor(k, id)),
  );
  return {
    entries: parse(e[1], []),
    workouts: parse(w[1], []),
    settings: { ...DEFAULT_SETTINGS, ...parse(st[1], {}) },
    sleeps: parse(sl[1], []),
  };
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}

/** Recently logged foods (unique by name), newest first — handy for quick re-adding. */
export function recentFoods(entries: Entry[], limit = 8): Entry[] {
  const seen = new Set<string>();
  const out: Entry[] = [];
  for (const e of [...entries].sort((a, b) => b.createdAt - a.createdAt)) {
    const k = e.name.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(e);
    if (out.length >= limit) break;
  }
  return out;
}
