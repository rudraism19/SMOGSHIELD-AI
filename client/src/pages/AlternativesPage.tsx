import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Info, Leaf, Plus } from 'lucide-react';
import { SUSTAINABLE_ALTERNATIVES } from '@shared/constants';
import { getActiveAqiInfo } from '@shared/aqiScales';
import type { SustainableAlternative } from '@shared/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAppContext } from '@/context/AppContext';

const CATEGORIES: Array<{ id: 'all' | SustainableAlternative['category']; label: string }> = [
  { id: 'all', label: 'All Categories' },
  { id: 'walking', label: 'Walking' },
  { id: 'cycling', label: 'Cycling' },
  { id: 'public_transit', label: 'Public Transit' },
  { id: 'carpooling', label: 'Carpooling' },
  { id: 'electric_mobility', label: 'Electric Mobility' },
  { id: 'trip_reduction', label: 'Trip Reduction' },
  { id: 'efficient_appliances', label: 'Efficient Appliances' },
  { id: 'clean_household_energy', label: 'Clean Household Energy' },
];

export function AlternativesPage() {
  const { snapshot, familyProfile, adoptedHabits, toggleAdoptedHabit } = useAppContext();
  const [selectedCategory, setSelectedCategory] =
    useState<'all' | SustainableAlternative['category']>('all');
  const [weeklyKm, setWeeklyKm] = useState(40);

  const activeAqi = snapshot?.current?.usAqiInfo
    ? getActiveAqiInfo(
        familyProfile.preferredScale,
        snapshot.current.usAqiInfo,
        snapshot.current.cpcbAqiInfo
      )
    : null;
  const usAqiVal = snapshot?.current?.usAqiInfo?.value ?? null;

  const filtered = useMemo(
    () =>
      selectedCategory === 'all'
        ? SUSTAINABLE_ALTERNATIVES
        : SUSTAINABLE_ALTERNATIVES.filter((item) => item.category === selectedCategory),
    [selectedCategory]
  );

  const formatMonthlyEstimate = (alt: SustainableAlternative): string => {
    if (alt.unitType === 'per_month_household') {
      return `Est. ${alt.co2KgPerKmOrUnitMin}–${alt.co2KgPerKmOrUnitMax} kg CO2e / month`;
    }
    const monthlyKm = Math.max(0, weeklyKm) * 4.3;
    const minKg = Math.round(monthlyKm * alt.co2KgPerKmOrUnitMin * 10) / 10;
    const maxKg = Math.round(monthlyKm * alt.co2KgPerKmOrUnitMax * 10) / 10;
    return `Est. ${minKg}–${maxKg} kg CO2e / month (for ${weeklyKm} km/wk)`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl flex items-center gap-2">
            <Leaf className="h-7 w-7 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>Low-Emission Alternative Finder</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Compare conventional habits against cleaner alternatives with transparent emission ranges and smog-safety screening.
          </p>
        </div>

        <Badge variant="emerald">{adoptedHabits.length} Adopted by Household</Badge>
      </div>

      {/* Transparent Methodology Disclosure + Distance Input */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Alert variant="info" className="lg:col-span-8">
          <Info className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <AlertTitle>Transparent Estimate &amp; Assumption Policy</AlertTitle>
            <AlertDescription className="text-xs leading-relaxed">
              All emission figures below are clearly labeled range estimates based on standard
              DEFRA/IPCC passenger and household emission-factor ranges. Exact savings depend on
              your vehicle fuel efficiency, occupancy, and regional power-grid mix.
            </AlertDescription>
          </div>
        </Alert>

        <Card className="lg:col-span-4">
          <CardContent className="p-4 space-y-1.5">
            <Label htmlFor="weekly-km-input">Weekly Commute/Errand Distance (km)</Label>
            <Input
              id="weekly-km-input"
              type="number"
              min={0}
              max={600}
              value={weeklyKm}
              onChange={(e) => setWeeklyKm(Math.max(0, Math.min(600, Number(e.target.value) || 0)))}
            />
            <p className="text-[11px] text-muted-foreground">
              Used to scale transport estimate ranges (~4.3 weeks/month).
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter sustainable alternatives by category">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              selectedCategory === cat.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Alternative Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((alt) => {
          const isAdopted = adoptedHabits.includes(alt.id);
          const showSmogWarning =
            alt.aqiCautionThreshold !== undefined &&
            usAqiVal !== null &&
            usAqiVal >= alt.aqiCautionThreshold;

          return (
            <Card key={alt.id} className={isAdopted ? 'border-emerald-500/60' : undefined}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant="outline" className="mb-1.5 uppercase text-[10px]">
                      {alt.category.replace('_', ' ')}
                    </Badge>
                    <CardTitle className="text-base">{alt.title}</CardTitle>
                    <CardDescription className="text-xs mt-1">
                      Feasibility:{' '}
                      <strong className="capitalize text-foreground">{alt.feasibilityBase}</strong>
                      {activeAqi ? ` • Current US AQI: ${usAqiVal ?? 'N/A'}` : ''}
                    </CardDescription>
                  </div>

                  <Button
                    type="button"
                    variant={isAdopted ? 'emerald' : 'outline'}
                    size="sm"
                    onClick={() => toggleAdoptedHabit(alt.id)}
                    aria-pressed={isAdopted}
                  >
                    {isAdopted ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>Adopted</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Adopt</span>
                      </>
                    )}
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 text-xs leading-relaxed">
                {showSmogWarning && alt.aqiCautionNote && (
                  <div className="rounded-xl border border-amber-400 bg-amber-50 p-2.5 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100 flex gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      <strong>Smog Screening Advisory:</strong> {alt.aqiCautionNote}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-muted/60 p-2.5">
                    <p className="font-bold text-muted-foreground">Conventional Choice</p>
                    <p className="mt-0.5">{alt.conventionalChoice}</p>
                  </div>
                  <div className="rounded-xl bg-emerald-500/10 p-2.5">
                    <p className="font-bold text-emerald-800 dark:text-emerald-300">
                      Sustainable Alternative
                    </p>
                    <p className="mt-0.5">{alt.sustainableAlternative}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-border p-3 space-y-1.5">
                  <p className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    {formatMonthlyEstimate(alt)}
                  </p>
                  <p>
                    <strong>Cost Implications:</strong> {alt.costImplication}
                  </p>
                  <p>
                    <strong>Environmental Benefit:</strong> {alt.environmentalBenefit}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    <strong>Assumptions:</strong> {alt.assumptions}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
