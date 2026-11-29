import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  evaluateSmartAlerts,
  generateDeterministicAdvisory,
} from '@shared/recommendationEngine';
import type {
  AlertPreferences,
  DeterministicAdvisory,
  EnvironmentalSnapshot,
  FamilyProfile,
  GeoLocation,
  SmartAlert,
} from '@shared/types';
import { apiClient, type ApiHealthStatus } from '@/lib/api';
import {
  clearAllSmogShieldStorage,
  loadAdoptedHabits,
  loadAlertPreferences,
  loadCompletedRoutineIds,
  loadDemoMode,
  loadFamilyProfile,
  loadSavedLocation,
  loadThemeMode,
  saveAdoptedHabits,
  saveAlertPreferences,
  saveCompletedRoutineIds,
  saveDemoMode,
  saveFamilyProfile,
  saveLocation,
  saveThemeMode,
  type ThemeMode,
} from '@/lib/storage';

interface AppContextValue {
  location: GeoLocation;
  snapshot: EnvironmentalSnapshot | null;
  loadingSnapshot: boolean;
  snapshotError: string | null;
  geoStatus: string | null;
  familyProfile: FamilyProfile;
  advisory: DeterministicAdvisory | null;
  alertPreferences: AlertPreferences;
  alerts: SmartAlert[];
  completedRoutineIds: string[];
  adoptedHabits: string[];
  demoMode: boolean;
  theme: ThemeMode;
  apiHealth: ApiHealthStatus | null;
  assistantDraftPrompt: string | null;
  setAssistantDraftPrompt: (prompt: string | null) => void;
  selectLocation: (loc: GeoLocation) => void;
  requestBrowserGeolocation: () => void;
  refreshEnvironment: () => Promise<void>;
  updateFamilyProfile: (profile: FamilyProfile) => void;
  toggleRoutineItem: (id: string) => void;
  toggleAdoptedHabit: (id: string) => void;
  updateAlertPreferences: (prefs: AlertPreferences) => void;
  setDemoMode: (enabled: boolean) => void;
  setTheme: (mode: ThemeMode) => void;
  resetAllData: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useState<GeoLocation>(() => loadSavedLocation());
  const [snapshot, setSnapshot] = useState<EnvironmentalSnapshot | null>(null);
  const [loadingSnapshot, setLoadingSnapshot] = useState<boolean>(true);
  const [snapshotError, setSnapshotError] = useState<string | null>(null);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [familyProfile, setFamilyProfile] = useState<FamilyProfile>(() => loadFamilyProfile());
  const [alertPreferences, setAlertPreferences] = useState<AlertPreferences>(() =>
    loadAlertPreferences()
  );
  const [completedRoutineIds, setCompletedRoutineIds] = useState<string[]>(() =>
    loadCompletedRoutineIds()
  );
  const [adoptedHabits, setAdoptedHabits] = useState<string[]>(() => loadAdoptedHabits());
  const [demoMode, setDemoModeState] = useState<boolean>(() => loadDemoMode());
  const [theme, setThemeState] = useState<ThemeMode>(() => loadThemeMode());
  const [apiHealth, setApiHealth] = useState<ApiHealthStatus | null>(null);
  const [assistantDraftPrompt, setAssistantDraftPrompt] = useState<string | null>(null);

  const clientCacheRef = useRef<Map<string, { data: EnvironmentalSnapshot; ts: number }>>(
    new Map()
  );
  const fetchSequenceRef = useRef(0);

  // Sync theme class on document root
  useEffect(() => {
    const root = document.documentElement;
    const prefersDark =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  // Fetch API health status once
  useEffect(() => {
    let active = true;
    apiClient
      .getHealth()
      .then((h) => {
        if (active) setApiHealth(h);
      })
      .catch(() => {
        // Non-blocking health check
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchEnvironment = useCallback(
    async (loc: GeoLocation, forceDemo: boolean, bypassClientCache = false) => {
      const requestId = ++fetchSequenceRef.current;
      const key = `${loc.latitude.toFixed(2)},${loc.longitude.toFixed(2)},${forceDemo}`;
      const cached = clientCacheRef.current.get(key);
      if (
        !bypassClientCache &&
        cached &&
        cached.data?.current?.usAqiInfo &&
        Date.now() - cached.ts < 5 * 60_000
      ) {
        if (requestId === fetchSequenceRef.current) {
          setSnapshot(cached.data);
          setLoadingSnapshot(false);
          setSnapshotError(null);
        }
        return;
      }

      setLoadingSnapshot(true);
      setSnapshotError(null);
      try {
        const data = await apiClient.getCurrentEnvironment(loc, forceDemo);
        if (requestId !== fetchSequenceRef.current) return;
        clientCacheRef.current.set(key, { data, ts: Date.now() });
        setSnapshot(data);
      } catch (err) {
        if (requestId !== fetchSequenceRef.current) return;
        setSnapshotError(
          err instanceof Error ? err.message : 'Failed to load environmental data.'
        );
      } finally {
        if (requestId === fetchSequenceRef.current) {
          setLoadingSnapshot(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    void fetchEnvironment(location, demoMode);
  }, [location, demoMode, fetchEnvironment]);

  const selectLocation = useCallback((loc: GeoLocation) => {
    setGeoStatus(null);
    setLocation(loc);
    saveLocation(loc);
  }, []);

  const requestBrowserGeolocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('Browser geolocation is unavailable on this device. Search your city manually.');
      return;
    }

    setGeoStatus('Requesting location permission from your browser...');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const geoLoc: GeoLocation = {
          name: 'Current Location',
          country: 'Browser GPS',
          latitude: Math.round(latitude * 1000) / 1000,
          longitude: Math.round(longitude * 1000) / 1000,
          source: 'geolocation',
        };
        setGeoStatus('Using your device coordinates for local AQI & weather.');
        setLocation(geoLoc);
        saveLocation(geoLoc);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGeoStatus('Location permission declined. Search and select any city manually.');
        } else {
          setGeoStatus('Unable to obtain GPS fix. Please select a city manually.');
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  }, []);

  const refreshEnvironment = useCallback(async () => {
    await fetchEnvironment(location, demoMode, true);
  }, [location, demoMode, fetchEnvironment]);

  const updateFamilyProfile = useCallback((profile: FamilyProfile) => {
    setFamilyProfile(profile);
    saveFamilyProfile(profile);
  }, []);

  const toggleRoutineItem = useCallback((id: string) => {
    setCompletedRoutineIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      saveCompletedRoutineIds(next);
      return next;
    });
  }, []);

  const toggleAdoptedHabit = useCallback((id: string) => {
    setAdoptedHabits((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      saveAdoptedHabits(next);
      return next;
    });
  }, []);

  const updateAlertPreferences = useCallback((prefs: AlertPreferences) => {
    setAlertPreferences(prefs);
    saveAlertPreferences(prefs);
  }, []);

  const setDemoMode = useCallback((enabled: boolean) => {
    setDemoModeState(enabled);
    saveDemoMode(enabled);
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
    saveThemeMode(mode);
  }, []);

  const resetAllData = useCallback(() => {
    clearAllSmogShieldStorage();
    clientCacheRef.current.clear();
    setLocation(loadSavedLocation());
    setFamilyProfile(loadFamilyProfile());
    setAlertPreferences(loadAlertPreferences());
    setCompletedRoutineIds([]);
    setAdoptedHabits([]);
    setDemoModeState(false);
    setThemeState('light');
  }, []);

  const advisory = useMemo(
    () =>
      snapshot?.current?.usAqiInfo
        ? generateDeterministicAdvisory(snapshot, familyProfile)
        : null,
    [snapshot, familyProfile]
  );

  const alerts = useMemo(
    () =>
      snapshot?.current?.usAqiInfo
        ? evaluateSmartAlerts(snapshot, alertPreferences)
        : [],
    [snapshot, alertPreferences]
  );

  const value: AppContextValue = {
    location,
    snapshot,
    loadingSnapshot,
    snapshotError,
    geoStatus,
    familyProfile,
    advisory,
    alertPreferences,
    alerts,
    completedRoutineIds,
    adoptedHabits,
    demoMode,
    theme,
    apiHealth,
    assistantDraftPrompt,
    setAssistantDraftPrompt,
    selectLocation,
    requestBrowserGeolocation,
    refreshEnvironment,
    updateFamilyProfile,
    toggleRoutineItem,
    toggleAdoptedHabit,
    updateAlertPreferences,
    setDemoMode,
    setTheme,
    resetAllData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
}
