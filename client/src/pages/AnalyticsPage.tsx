import { useMemo, useState } from 'react';
import { Activity, Table2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SUSTAINABLE_ALTERNATIVES, WHO_GUIDELINES_2021 } from '@shared/constants';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAppContext } from '@/context/AppContext';

export function AnalyticsPage() {
  const { snapshot, familyProfile, completedRoutineIds, adoptedHabits } = useAppContext();
  const [showDataTables, setShowDataTables] = useState(false);

  const hourlyData = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.hourly24h.map((h) => ({
      hour: h.hourLabel,
      aqi: familyProfile.preferredScale === 'CPCB_NAQI' ? h.cpcbAqi : h.usAqi,
      pm25: h.pm25,
      pm10: h.pm10,
      wind: h.windSpeedKmh,
    }));
  }, [snapshot, familyProfile.preferredScale]);

  const whoComparisonData = useMemo(() => {
    if (!snapshot) return [];
    const p = snapshot.current.pollutants;
    const rows = [
      { pollutant: 'PM2.5', observed: p.pm25, whoLimit: WHO_GUIDELINES_2021.pm25_24h },
      { pollutant: 'PM10', observed: p.pm10, whoLimit: WHO_GUIDELINES_2021.pm10_24h },
      { pollutant: 'NO2', observed: p.no2, whoLimit: WHO_GUIDELINES_2021.no2_24h },
      { pollutant: 'SO2', observed: p.so2, whoLimit: WHO_GUIDELINES_2021.so2_24h },
      { pollutant: 'O3', observed: p.o3, whoLimit: WHO_GUIDELINES_2021.o3_8h },
    ];
    return rows.filter((r) => r.observed !== null);
  }, [snapshot]);

  const actionImpactData = useMemo(() => {
    const adopted = SUSTAINABLE_ALTERNATIVES.filter((a) => adoptedHabits.includes(a.id));
    return adopted.map((a) => ({
      name: a.category.replace('_', ' '),
      minCo2Kg:
        a.unitType === 'per_month_household'
          ? a.co2KgPerKmOrUnitMin
          : Math.round(a.co2KgPerKmOrUnitMin * 160 * 10) / 10,
      maxCo2Kg:
        a.unitType === 'per_month_household'
          ? a.co2KgPerKmOrUnitMax
          : Math.round(a.co2KgPerKmOrUnitMax * 160 * 10) / 10,
    }));
  }, [adoptedHabits]);

  if (!snapshot) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">
        Loading pollution telemetry for analytics...
      </div>
    );
  }

  const scaleLabel = familyProfile.preferredScale === 'CPCB_NAQI' ? 'CPCB NAQI' : 'US AQI';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl flex items-center gap-2">
            <Activity
              className="h-7 w-7 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>Pollution Insights &amp; Analytics</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            {snapshot.location.name} • {scaleLabel} trends, particulate dynamics, and household action metrics.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowDataTables((prev) => !prev)}
          aria-pressed={showDataTables}
        >
          <Table2 className="h-4 w-4" aria-hidden="true" />
          <span>{showDataTables ? 'Show Visual Charts' : 'Show Accessible Data Tables'}</span>
        </Button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Routine Steps Completed Today</p>
            <p className="mt-1 font-mono text-2xl font-bold">{completedRoutineIds.length} / 6</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Adopted Clean-Air Habits</p>
            <p className="mt-1 font-mono text-2xl font-bold">{adoptedHabits.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">7-Day Peak PM2.5 Forecast</p>
            <p className="mt-1 font-mono text-2xl font-bold">
              {snapshot.dailyTrend.length > 0
                ? `${Math.max(...snapshot.dailyTrend.map((d) => d.pm25Max ?? 0))} µg/m³`
                : 'N/A'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Data Telemetry Source</p>
            <div className="mt-1.5">
              <Badge variant={snapshot.isDemoData ? 'amber' : 'emerald'}>
                {snapshot.isDemoData ? 'Labeled Demo Dataset' : 'Live Open-Meteo'}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Hourly PM2.5 & PM10 Variation */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">24-Hour PM2.5 &amp; PM10 Variation (µg/m³)</CardTitle>
            <CardDescription>
              Tracks diurnal morning/evening smog peaks and afternoon dispersion.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {showDataTables ? (
              <div className="max-h-64 overflow-auto text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="py-1.5 pr-2">Hour</th>
                      <th className="py-1.5 pr-2">{scaleLabel}</th>
                      <th className="py-1.5 pr-2">PM2.5 (µg/m³)</th>
                      <th className="py-1.5">PM10 (µg/m³)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hourlyData.map((row) => (
                      <tr key={row.hour} className="border-b border-border/50">
                        <td className="py-1 pr-2 font-mono">{row.hour}</td>
                        <td className="py-1 pr-2 font-mono">{row.aqi ?? 'N/A'}</td>
                        <td className="py-1 pr-2 font-mono">{row.pm25 ?? 'N/A'}</td>
                        <td className="py-1 font-mono">{row.pm10 ?? 'N/A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="h-64 w-full" role="img" aria-label="24-hour PM2.5 and PM10 variation line chart">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={hourlyData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="pm25" name="PM2.5 (µg/m³)" stroke="#059669" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="pm10" name="PM10 (µg/m³)" stroke="#0d9488" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 2. Weekly Pollution & Wind Comparison */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">7-Day Pollution vs Wind Dispersion</CardTitle>
            <CardDescription>
              Higher wind speed (km/h) typically lowers daily mean PM2.5 (µg/m³).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {showDataTables ? (
              <div className="max-h-64 overflow-auto text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="py-1.5 pr-2">Day</th>
                      <th className="py-1.5 pr-2">Mean PM2.5</th>
                      <th className="py-1.5 pr-2">Max PM2.5</th>
                      <th className="py-1.5">Wind (km/h)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.dailyTrend.map((d) => (
                      <tr key={d.date} className="border-b border-border/50">
                        <td className="py-1 pr-2">{d.dayLabel}</td>
                        <td className="py-1 pr-2 font-mono">{d.pm25Mean ?? 'N/A'}</td>
                        <td className="py-1 pr-2 font-mono">{d.pm25Max ?? 'N/A'}</td>
                        <td className="py-1 font-mono">{d.windSpeedMeanKmh ?? 'N/A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="h-64 w-full" role="img" aria-label="7-day PM2.5 and wind speed chart">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={snapshot.dailyTrend}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="dayLabel" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="pm25Mean" name="Mean PM2.5 (µg/m³)" fill="#0f3f2f" radius={[4, 4, 0, 0]} />
                    <Line type="monotone" dataKey="windSpeedMeanKmh" name="Max Wind (km/h)" stroke="#84cc16" strokeWidth={2.5} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 3. Observed Pollutants vs WHO 2021 Guidelines */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Observed Pollutants vs WHO 2021 Guidelines (µg/m³)</CardTitle>
            <CardDescription>
              Only verified available pollutants are charted; unavailable sensors are omitted.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full" role="img" aria-label="Observed pollutants compared against WHO 2021 guidelines">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={whoComparisonData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="pollutant" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="observed" name="Observed (µg/m³)" fill="#d97706" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="whoLimit" name="WHO 2021 Ref (µg/m³)" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* 4. Estimated Emissions Avoided Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Adopted Habit Emission Estimates (kg CO2e/month)</CardTitle>
            <CardDescription>
              Estimated min–max range for your {adoptedHabits.length} adopted low-emission habits (assumes ~160 km/mo for travel habits).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {actionImpactData.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                Adopt habits in the <strong>Low-Emission Finder</strong> to visualize your estimated monthly CO2e reduction range.
              </div>
            ) : (
              <div className="h-64 w-full" role="img" aria-label="Estimated CO2e avoided range per adopted habit">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={actionImpactData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="minCo2Kg" name="Conservative Est (kg)" fill="#0d9488" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="maxCo2Kg" name="Upper Est (kg)" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
