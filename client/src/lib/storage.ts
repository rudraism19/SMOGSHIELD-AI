import {
  DEFAULT_ALERT_PREFERENCES,
  DEFAULT_FAMILY_PROFILE,
  PRESET_LOCATIONS,
} from '@shared/constants';
import { familyProfileSchema, geoLocationSchema } from '@shared/validation';
import type {
  AlertPreferences,
  ChatMessage,
  FamilyProfile,
  GeoLocation,
} from '@shared/types';

const KEYS = {
  location: 'smogshield_location_v1',
  family: 'smogshield_family_v1',
  chat: 'smogshield_chat_v1',
  alertPrefs: 'smogshield_alert_prefs_v1',
  theme: 'smogshield_theme_v1',
  demoMode: 'smogshield_demo_mode_v1',
  adoptedHabits: 'smogshield_adopted_habits_v1',
  indoorChecklist: 'smogshield_indoor_checklist_v1',
  routinePrefix: 'smogshield_routine_done_v1_',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

export function loadSavedLocation(): GeoLocation {
  const raw = readJson<unknown>(KEYS.location, null);
  const parsed = geoLocationSchema.safeParse(raw);
  return parsed.success ? parsed.data : PRESET_LOCATIONS[0]!;
}

export function saveLocation(location: GeoLocation): void {
  writeJson(KEYS.location, location);
}

export function loadFamilyProfile(): FamilyProfile {
  const raw = readJson<unknown>(KEYS.family, null);
  const parsed = familyProfileSchema.safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_FAMILY_PROFILE;
}

export function saveFamilyProfile(profile: FamilyProfile): void {
  writeJson(KEYS.family, profile);
}

export function loadChatHistory(): ChatMessage[] {
  const raw = readJson<ChatMessage[]>(KEYS.chat, []);
  return Array.isArray(raw) ? raw.slice(-30) : [];
}

export function saveChatHistory(messages: ChatMessage[]): void {
  writeJson(KEYS.chat, messages.slice(-30));
}

export function clearChatHistory(): void {
  try {
    window.localStorage.removeItem(KEYS.chat);
  } catch {
    // ignore
  }
}

export function loadAlertPreferences(): AlertPreferences {
  const raw = readJson<Partial<AlertPreferences>>(KEYS.alertPrefs, {});
  return { ...DEFAULT_ALERT_PREFERENCES, ...raw };
}

export function saveAlertPreferences(prefs: AlertPreferences): void {
  writeJson(KEYS.alertPrefs, prefs);
}

export type ThemeMode = 'light' | 'dark' | 'system';

export function loadThemeMode(): ThemeMode {
  const raw = readJson<string>(KEYS.theme, 'light');
  return raw === 'dark' || raw === 'system' || raw === 'light' ? raw : 'light';
}

export function saveThemeMode(theme: ThemeMode): void {
  writeJson(KEYS.theme, theme);
}

export function loadDemoMode(): boolean {
  return readJson<boolean>(KEYS.demoMode, false);
}

export function saveDemoMode(enabled: boolean): void {
  writeJson(KEYS.demoMode, enabled);
}

export function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function loadCompletedRoutineIds(dateKey = getTodayDateKey()): string[] {
  const raw = readJson<string[]>(`${KEYS.routinePrefix}${dateKey}`, []);
  return Array.isArray(raw) ? raw : [];
}

export function saveCompletedRoutineIds(ids: string[], dateKey = getTodayDateKey()): void {
  writeJson(`${KEYS.routinePrefix}${dateKey}`, ids);
}

export function loadAdoptedHabits(): string[] {
  const raw = readJson<string[]>(KEYS.adoptedHabits, []);
  return Array.isArray(raw) ? raw : [];
}

export function saveAdoptedHabits(ids: string[]): void {
  writeJson(KEYS.adoptedHabits, ids);
}

export interface IndoorChecklistState {
  hazardsRemoved: string[];
  upgradesDone: string[];
}

export function loadIndoorChecklist(): IndoorChecklistState {
  const raw = readJson<Partial<IndoorChecklistState>>(KEYS.indoorChecklist, {});
  return {
    hazardsRemoved: Array.isArray(raw.hazardsRemoved) ? raw.hazardsRemoved : [],
    upgradesDone: Array.isArray(raw.upgradesDone) ? raw.upgradesDone : [],
  };
}

export function saveIndoorChecklist(state: IndoorChecklistState): void {
  writeJson(KEYS.indoorChecklist, state);
}

export function clearAllSmogShieldStorage(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k?.startsWith('smogshield_')) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
