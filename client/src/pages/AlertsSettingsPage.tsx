import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCircle2,
  Database,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import type { AlertPreferences } from '@shared/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useAppContext } from '@/context/AppContext';
import { formatTimestamp } from '@/lib/utils';

export function AlertsSettingsPage() {
  const {
    snapshot,
    alerts,
    alertPreferences,
    updateAlertPreferences,
    demoMode,
    setDemoMode,
    theme,
    setTheme,
    apiHealth,
    resetAllData,
  } = useAppContext();

  const [notifStatus, setNotifStatus] = useState<string | null>(null);
  const [resetConfirmed, setResetConfirmed] = useState(false);

  const updatePref = <K extends keyof AlertPreferences>(key: K, val: AlertPreferences[K]) => {
    updateAlertPreferences({ ...alertPreferences, [key]: val });
  };

  const handleEnableBrowserNotif = async (checked: boolean) => {
    if (!checked) {
      updatePref('browserNotifications', false);
      setNotifStatus('Browser notifications disabled.');
      return;
    }

    if (typeof Notification === 'undefined') {
      setNotifStatus('Browser Notification API is unsupported in this browser.');
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      updatePref('browserNotifications', true);
      setNotifStatus('Browser notifications enabled for live high-smog thresholds.');
      new Notification('SmogShield AI Alerts Enabled', {
        body: `Monitoring ${snapshot?.location.name ?? 'your city'} for AQI spikes.`,
      });
    } else {
      updatePref('browserNotifications', false);
      setNotifStatus('Notification permission denied; alerts remain visible inside Alert Center.');
    }
  };

  const isReadingValid = Boolean(snapshot && !snapshot.isStale && snapshot.readingTime);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl flex items-center gap-2">
            <Bell className="h-7 w-7 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>Smart Alerts &amp; Platform Settings</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Real-time pollution triggers, threshold rules, appearance, and data transparency settings.
          </p>
        </div>
        <Badge variant={isReadingValid ? 'emerald' : 'danger'}>
          {isReadingValid ? 'Alert Engine Active' : 'Readings Stale / Missing'}
        </Badge>
      </div>

      {/* Active Alerts Section */}
      <section aria-labelledby="active-alerts-heading" className="space-y-3">
        <h2 id="active-alerts-heading" className="text-lg font-bold">
          Active Smart Alerts
        </h2>

        {!isReadingValid ? (
          <Alert variant="warning">
            <BellOff className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <AlertTitle>Smart Alerts Paused — Stale or Unavailable Readings</AlertTitle>
              <AlertDescription>
                SmogShield AI never generates pollution alerts from stale or missing telemetry.
                Refresh environmental data once connectivity resumes.
              </AlertDescription>
            </div>
          </Alert>
        ) : alerts.length === 0 ? (
          <Alert variant="info">
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <AlertTitle>No Active Alerts Triggered</AlertTitle>
              <AlertDescription>
                Current conditions in {snapshot?.location.name} are below your{' '}
                {alertPreferences.aqiThreshold} ({alertPreferences.scale}) alert threshold, or
                alert categories are turned off.
              </AlertDescription>
            </div>
          </Alert>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => (
              <Alert
                key={alert.id}
                variant={
                  alert.severity === 'critical'
                    ? 'critical'
                    : alert.severity === 'warning'
                      ? 'warning'
                      : 'info'
                }
              >
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <AlertTitle>{alert.title}</AlertTitle>
                    <Badge variant="outline" className="uppercase text-[10px]">
                      {alert.type.replace('_', ' ')}
                    </Badge>
                  </div>
                  <AlertDescription className="text-xs space-y-1">
                    <p>{alert.message}</p>
                    <p>
                      <strong>Action:</strong> {alert.actionHint}
                    </p>
                    <p className="opacity-75">
                      Trigger: {alert.triggerDetail} • Verified reading:{' '}
                      {formatTimestamp(alert.validReadingTime)}
                    </p>
                  </AlertDescription>
                </div>
              </Alert>
            ))}
          </div>
        )}
      </section>

      {/* Preferences & Platform Settings Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Notification Preferences */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Notification Preferences</CardTitle>
            <CardDescription>
              Customize AQI alert thresholds and trigger categories.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <Label htmlFor="alerts-enabled">Enable Smart Alerts</Label>
              <Switch
                id="alerts-enabled"
                checked={alertPreferences.enabled}
                onCheckedChange={(v) => updatePref('enabled', v)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="aqi-threshold">Alert Threshold ({alertPreferences.scale})</Label>
                <Input
                  id="aqi-threshold"
                  type="number"
                  min={50}
                  max={450}
                  step={10}
                  value={alertPreferences.aqiThreshold}
                  onChange={(e) =>
                    updatePref(
                      'aqiThreshold',
                      Math.max(50, Math.min(450, Number(e.target.value) || 150))
                    )
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="alert-scale-toggle">Threshold Scale</Label>
                <div className="flex gap-1.5 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant={alertPreferences.scale === 'US_AQI' ? 'default' : 'outline'}
                    onClick={() => updatePref('scale', 'US_AQI')}
                  >
                    US AQI
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={alertPreferences.scale === 'CPCB_NAQI' ? 'default' : 'outline'}
                    onClick={() => updatePref('scale', 'CPCB_NAQI')}
                  >
                    CPCB
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-border">
              {[
                ['notifySevere', 'Severe / Threshold Exceedance Alerts'],
                ['notifyDeteriorating', 'Deteriorating 6-Hour Forecast Alerts'],
                ['notifyUpcomingSpike', 'Upcoming High-Pollution Spike Warnings'],
                ['notifyDailyActions', 'Daily Optimal Activity Window Notices'],
                ['notifyIndoorReminders', 'Indoor Air Hygiene Reminders'],
              ].map(([key, label]) => (
                <div key={key} className="flex items-center justify-between">
                  <Label htmlFor={`pref-${key}`}>{label}</Label>
                  <Switch
                    id={`pref-${key}`}
                    checked={Boolean(alertPreferences[key as keyof AlertPreferences])}
                    onCheckedChange={(v) =>
                      updatePref(key as keyof AlertPreferences, v as never)
                    }
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border">
              <div>
                <Label htmlFor="browser-notifs">Browser Push Notifications</Label>
                <p className="text-xs text-muted-foreground">Optional desktop/mobile alert banner</p>
              </div>
              <Switch
                id="browser-notifs"
                checked={alertPreferences.browserNotifications}
                onCheckedChange={(v) => void handleEnableBrowserNotif(v)}
              />
            </div>

            {notifStatus && (
              <p className="text-xs text-muted-foreground" role="status">
                {notifStatus}
              </p>
            )}
          </CardContent>
        </Card>

        {/* System, Demo Mode, Theme & Privacy */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Appearance, Demo Mode &amp; Privacy</CardTitle>
            <CardDescription>
              Configure visual mode, test fallback datasets, and inspect API status.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 text-sm">
            <div className="space-y-2">
              <Label>Theme Appearance</Label>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['light', 'Light Alabaster', Sun],
                    ['dark', 'Dark Charcoal', Moon],
                    ['system', 'System Auto', ShieldCheck],
                  ] as const
                ).map(([mode, label, Icon]) => (
                  <Button
                    key={mode}
                    type="button"
                    size="sm"
                    variant={theme === mode ? 'default' : 'outline'}
                    onClick={() => setTheme(mode)}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{label}</span>
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 p-3">
              <div className="pr-3">
                <Label htmlFor="demo-mode-switch">Explicit Demo Dataset Mode</Label>
                <p className="text-xs text-muted-foreground">
                  Uses clearly labeled winter-smog demo readings instead of live Open-Meteo APIs.
                </p>
              </div>
              <Switch
                id="demo-mode-switch"
                checked={demoMode}
                onCheckedChange={setDemoMode}
              />
            </div>

            <div className="rounded-xl border border-border p-3.5 text-xs space-y-1.5">
              <p className="font-semibold flex items-center gap-1.5">
                <Database className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>Backend Service Diagnostics</span>
              </p>
              <p>
                <strong>AI Provider:</strong>{' '}
                {apiHealth?.aiMode === 'gemini-live'
                  ? `Google Gemini (${apiHealth.aiModel}) — Server-side Key Protected`
                  : 'Offline Deterministic Reasoning Mode (Configure GEMINI_API_KEY in .env for live Gemini)'}
              </p>
              <p>
                <strong>Persistence:</strong>{' '}
                {apiHealth?.supabaseConfigured
                  ? 'Supabase Connected + LocalStorage'
                  : 'LocalStorage Only + Demo Community Data'}
              </p>
            </div>

            <div className="pt-2 border-t border-border flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold">Clear Local Browser Preferences</p>
                <p className="text-xs text-muted-foreground">
                  Resets family profile, chat history, checklists, and habits.
                </p>
              </div>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => {
                  resetAllData();
                  setResetConfirmed(true);
                  window.setTimeout(() => setResetConfirmed(false), 3000);
                }}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Reset Data</span>
              </Button>
            </div>
            {resetConfirmed && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400" role="status">
                All local browser data reset to defaults.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
