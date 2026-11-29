import { useMemo } from 'react';
import {
  ArrowRight,
  Bot,
  CloudSun,
  Droplets,
  Gauge,
  RefreshCw,
  ShieldAlert,
  Thermometer,
  Wind,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getActiveAqiInfo } from '@shared/aqiScales';
import { WHO_GUIDELINES_2021 } from '@shared/constants';
import { AqiStatusBadge } from '@/components/shared/AqiStatusBadge';
import { LocationPicker } from '@/components/shared/LocationPicker';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAppContext } from '@/context/AppContext';
import {
  cn,
  formatPollutantValue,
  formatTimestamp,
  getAqiVisualTokens,
} from '@/lib/utils';

const QUICK_AI_QUESTIONS = [
  'Is it safe for my children to play outside today?',
  'Can my elderly parents go for a morning walk?',
  'Is cycling or public transport a better option today?',
];

export function DashboardPage() {
  const {
    snapshot,
    loadingSnapshot,
    snapshotError,
    refreshEnvironment,
    familyProfile,
    updateFamilyProfile,
    advisory,
    setAssistantDraftPrompt,
  } = useAppContext();
  const navigate = useNavigate();

  const activeAqi = useMemo(() => {
    if (!snapshot?.current?.usAqiInfo) return null;
    return getActiveAqiInfo(
      familyProfile.preferredScale,
      snapshot.current.usAqiInfo,
      snapshot.current.cpcbAqiInfo
    );
  }, [snapshot, familyProfile.preferredScale]);

  const hourlyChartData = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.hourly24h.map((pt) => ({
      hour: pt.hourLabel,
      aqi: familyProfile.preferredScale === 'CPCB_NAQI' ? pt.cpcbAqi : pt.usAqi,
      pm25: pt.pm25,
      pm10: pt.pm10,
    }));
  }, [snapshot, familyProfile.preferredScale]);

  const handleAskAI = (question: string) => {
    setAssistantDraftPrompt(question);
    navigate('/assistant');
  };

  const toggleScale = (scale: 'US_AQI' | 'CPCB_NAQI') => {
    updateFamilyProfile({ ...familyProfile, preferredScale: scale });
  };

  if (loadingSnapshot && !snapshot) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
        <LocationPicker />
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  if (snapshotError && !snapshot) {
    return (
      <div className="space-y-4">
        <LocationPicker />
        <Alert variant="critical">
          <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <AlertTitle>Unable to load environmental snapshot</AlertTitle>
            <AlertDescription>
              {snapshotError}. Check your backend server or enable Demo Mode in Alerts &amp; Settings.
            </AlertDescription>
          </div>
        </Alert>
      </div>
    );
  }

  if (!snapshot || !activeAqi) return null;

  const visual = getAqiVisualTokens(activeAqi.badgeVariant);
  const { pollutants, weather } = snapshot.current;

  const pollutantCards = [
    {
      name: 'PM2.5',
      subtitle: 'Fine respirable particles',
      value: pollutants.pm25,
      whoLimit: WHO_GUIDELINES_2021.pm25_24h,
    },
    {
      name: 'PM10',
      subtitle: 'Coarse inhalable dust',
      value: pollutants.pm10,
      whoLimit: WHO_GUIDELINES_2021.pm10_24h,
    },
    {
      name: 'NO₂',
      subtitle: 'Traffic & combustion gas',
      value: pollutants.no2,
      whoLimit: WHO_GUIDELINES_2021.no2_24h,
    },
    {
      name: 'SO₂',
      subtitle: 'Industrial sulfur dioxide',
      value: pollutants.so2,
      whoLimit: WHO_GUIDELINES_2021.so2_24h,
    },
    {
      name: 'O₃',
      subtitle: 'Ground-level ozone',
      value: pollutants.o3,
      whoLimit: WHO_GUIDELINES_2021.o3_8h,
    },
    {
      name: 'CO',
      subtitle: 'Carbon monoxide',
      value: pollutants.co,
      whoLimit: WHO_GUIDELINES_2021.co_24h_ugm3,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Environmental Command Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            {snapshot.location.name}
            {snapshot.location.admin1 ? `, ${snapshot.location.admin1}` : ''},{' '}
            {snapshot.location.country} • Updated {formatTimestamp(snapshot.readingTime)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="AQI scale selection"
            className="inline-flex rounded-xl border border-border bg-card p-1"
          >
            <button
              type="button"
              onClick={() => toggleScale('CPCB_NAQI')}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer',
                familyProfile.preferredScale === 'CPCB_NAQI'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Indian CPCB NAQI
            </button>
            <button
              type="button"
              onClick={() => toggleScale('US_AQI')}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer',
                familyProfile.preferredScale === 'US_AQI'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              US EPA AQI
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshEnvironment()}
            disabled={loadingSnapshot}
          >
            <RefreshCw
              className={cn('h-4 w-4', loadingSnapshot && 'animate-spin')}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      <LocationPicker />

      {/* Top Grid: Live AQI + Weather + AI Entry Point */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Live AQI Card */}
        <Card className={cn('lg:col-span-5', visual.bg, visual.border)}>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider opacity-80">
                {activeAqi.scaleLabel}
              </span>
              <AqiStatusBadge info={activeAqi} />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className={cn('font-mono text-5xl font-bold tabular-nums', visual.text)}>
                  {activeAqi.value ?? 'Unavailable'}
                </p>
                <p className="mt-1 text-xs font-medium opacity-85">
                  {activeAqi.severityLabel}
                  {activeAqi.dominantPollutant
                    ? ` • Dominant: ${activeAqi.dominantPollutant}`
                    : ''}
                </p>
              </div>
              <div className="text-right text-xs space-y-1">
                <p className="font-semibold">
                  {familyProfile.preferredScale === 'CPCB_NAQI'
                    ? `US AQI: ${snapshot.current.usAqiInfo.value ?? 'N/A'}`
                    : `CPCB NAQI: ${snapshot.current.cpcbAqiInfo.value ?? 'N/A'}`}
                </p>
                {advisory?.whoExceedanceMultiple !== null && advisory && (
                  <p className="font-mono font-semibold">
                    {advisory.whoExceedanceMultiple}x WHO 24h PM2.5
                  </p>
                )}
              </div>
            </div>

            <p className="text-sm leading-relaxed font-medium">{activeAqi.healthAdvisory}</p>

            <div className="rounded-xl bg-white/60 dark:bg-black/25 p-3 text-[11px] space-y-1">
              <p>
                <strong>Scale Source:</strong> {activeAqi.sourceNote}
              </p>
              <p>
                <strong>Data Feed:</strong> {snapshot.dataSources.join(' + ')}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Weather & Winter Inversion Card */}
        <Card className="lg:col-span-4">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <CloudSun className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>Weather &amp; Dispersion</span>
              </CardTitle>
              <Badge
                variant={
                  weather.inversionRisk === 'high'
                    ? 'danger'
                    : weather.inversionRisk === 'moderate'
                      ? 'amber'
                      : 'emerald'
                }
              >
                Inversion: {weather.inversionRisk}
              </Badge>
            </div>
            <CardDescription>{weather.weatherLabel}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-muted/60 p-3">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Thermometer className="h-3.5 w-3.5" aria-hidden="true" />
                  Temperature
                </p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                  {weather.temperatureC !== null ? `${weather.temperatureC} °C` : 'N/A'}
                </p>
              </div>
              <div className="rounded-xl bg-muted/60 p-3">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                  Wind Speed
                </p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                  {weather.windSpeedKmh !== null ? `${weather.windSpeedKmh} km/h` : 'N/A'}
                </p>
              </div>
              <div className="rounded-xl bg-muted/60 p-3">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
                  Humidity
                </p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                  {weather.humidityPercent !== null ? `${weather.humidityPercent}%` : 'N/A'}
                </p>
              </div>
              <div className="rounded-xl bg-muted/60 p-3">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
                  Pressure
                </p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                  {weather.surfacePressureHpa !== null ? `${weather.surfacePressureHpa} hPa` : 'N/A'}
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {weather.inversionNote}
            </p>
          </CardContent>
        </Card>

        {/* Prominent AI Assistant Entry Point */}
        <Card className="lg:col-span-3 border-emerald-500/40 bg-gradient-to-b from-emerald-500/10 to-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Bot className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Ask SmogShield AI</span>
            </CardTitle>
            <CardDescription>
              Context-aware advice for {familyProfile.householdName} ({familyProfile.membersCount}{' '}
              members).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {QUICK_AI_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleAskAI(q)}
                className="w-full rounded-xl border border-border bg-card px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-emerald-500 hover:bg-muted cursor-pointer"
              >
                {q}
              </button>
            ))}
            <Button
              type="button"
              variant="emerald"
              size="sm"
              className="w-full mt-1"
              onClick={() => navigate('/assistant')}
            >
              <span>Open Full AI Chat</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Pollutant Breakdown Grid (Never invents missing readings) */}
      <section aria-labelledby="pollutants-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="pollutants-heading" className="text-lg font-bold">
            Pollutant Concentrations (µg/m³)
          </h2>
          <p className="text-xs text-muted-foreground">
            Compared against WHO 2021 24-hour / 8-hour guideline benchmarks. Missing readings remain explicitly unavailable.
          </p>
        </div>
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {pollutantCards.map((p) => {
            const ratio =
              p.value !== null ? Math.round((p.value / p.whoLimit) * 10) / 10 : null;
            return (
              <Card key={p.name}>
                <CardContent className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold">{p.name}</span>
                    {ratio !== null && (
                      <Badge variant={ratio > 2 ? 'danger' : ratio > 1 ? 'amber' : 'emerald'}>
                        {ratio}x WHO
                      </Badge>
                    )}
                  </div>
                  <p className="font-mono text-lg font-bold tabular-nums">
                    {formatPollutantValue(p.value)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {p.subtitle} • WHO ref: {p.whoLimit}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 24-Hour & 7-Day Forecast Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">24-Hour Pollution Forecast</CardTitle>
            <CardDescription>
              Hourly {familyProfile.preferredScale === 'CPCB_NAQI' ? 'CPCB NAQI' : 'US AQI'} and PM2.5 (µg/m³). Best window: {advisory?.safestOutdoorWindow}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {hourlyChartData.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Hourly forecast data unavailable for this location.
              </p>
            ) : (
              <div className="h-64 w-full" role="img" aria-label="24-hour AQI and PM2.5 forecast chart">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourlyChartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="aqi"
                      name={familyProfile.preferredScale === 'CPCB_NAQI' ? 'CPCB NAQI' : 'US AQI'}
                      stroke="#0f766e"
                      fill="#14b8a6"
                      fillOpacity={0.22}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="pm25"
                      name="PM2.5 (µg/m³)"
                      stroke="#059669"
                      fill="#10b981"
                      fillOpacity={0.14}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">7-Day Pollution Trend</CardTitle>
            <CardDescription>
              Daily mean &amp; peak PM2.5 (µg/m³) where forecast data is available ({snapshot.dailyTrend.length} days).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {snapshot.dailyTrend.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Multi-day forecast data unavailable from provider.
              </p>
            ) : (
              <div className="h-64 w-full" role="img" aria-label="Multi-day PM2.5 pollution trend chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={snapshot.dailyTrend} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="dayLabel" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="pm25Mean" name="Daily Mean PM2.5 (µg/m³)" fill="#0f3f2f" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="pm25Max" name="Daily Peak PM2.5 (µg/m³)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Personalized Daily Action Recommendations */}
      {advisory && (
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">
                Personalized Action Plan for {familyProfile.householdName}
              </CardTitle>
              <CardDescription>{advisory.headline}</CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => navigate('/routine')}>
              <span>Open Full 6-Part Routine</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-3">
            {advisory.dailyActions.map((action, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-border bg-muted/40 p-4 text-sm leading-relaxed"
              >
                <span className="mb-1 inline-block font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  ACTION 0{idx + 1}
                </span>
                <p>{action}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
