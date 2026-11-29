import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Fan,
  FlaskConical,
  Home,
  Info,
  ShieldCheck,
  Sprout,
  Wind,
} from 'lucide-react';
import { getActiveAqiInfo } from '@shared/aqiScales';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAppContext } from '@/context/AppContext';
import {
  loadIndoorChecklist,
  saveIndoorChecklist,
  type IndoorChecklistState,
} from '@/lib/storage';

interface LabGuideItem {
  id: string;
  title: string;
  evidence: 'Strong Evidence' | 'Moderate Evidence' | 'Myth-Busted';
  summary: string;
  actionableSteps: string;
}

const LAB_GUIDES: LabGuideItem[] = [
  {
    id: 'cross-ventilation',
    title: 'Timed Cross-Ventilation vs Sealing',
    evidence: 'Strong Evidence',
    summary:
      'Opening opposite windows when outdoor PM2.5 drops (typically 13:00–16:00) flushes indoor CO2 and cooking VOCs, while sealing during dawn/dusk traps out smog intrusion.',
    actionableSteps:
      'Use the live Ventilation Advisor above; avoid opening roadside windows during rush-hour or nocturnal inversions.',
  },
  {
    id: 'hepa-filtration',
    title: 'True HEPA Purifiers & DIY Corsi-Rosenthal Boxes',
    evidence: 'Strong Evidence',
    summary:
      'Mechanical H13/H14 HEPA purifiers and properly taped MERV-13 box-fan filters capture > 95% of indoor PM2.5 without generating ozone.',
    actionableSteps:
      'Size Clean Air Delivery Rate (CADR) to achieve 4–5 Air Changes per Hour (ACH) in bedrooms first; avoid ionizers/ozone generators.',
  },
  {
    id: 'wet-cleaning',
    title: 'Wet Mopping & Damp Microfiber Dusting',
    evidence: 'Strong Evidence',
    summary:
      'Dry brooms and feather dusters launch settled coarse PM10 and heavy-metal street dust right back into children’s breathing height.',
    actionableSteps:
      'Switch to damp microfiber mops and wet cloths daily; keep outdoor shoes on a washable entry mat.',
  },
  {
    id: 'no-indoor-smoke',
    title: 'Zero Indoor Tobacco, Vaping & Open Combustion',
    evidence: 'Strong Evidence',
    summary:
      'A single indoor cigarette or unvented biomass/kerosene heater spikes indoor PM2.5 above 300–600 µg/m³, dwarfing ambient urban smog.',
    actionableSteps:
      'Enforce a strict zero-smoke indoors policy and replace open solid-fuel/kerosene space heaters with electric or sealed heating.',
  },
  {
    id: 'incense-candles',
    title: 'Avoiding Unnecessary Incense, Candles & Mosquito Coils',
    evidence: 'Strong Evidence',
    summary:
      'Burning one incense stick or mosquito coil in a closed winter room emits fine particulates and PAHs equivalent to heavy traffic exposure.',
    actionableSteps:
      'Skip scented candles/incense on Poor+ AQI days; use bed nets or liquid/plug alternatives with ventilation instead of smoldering coils.',
  },
  {
    id: 'kitchen-exhaust',
    title: 'Kitchen Exhaust Hood & Clean Cooking Fuels',
    evidence: 'Strong Evidence',
    summary:
      'High-heat oil frying and unvented gas flames produce intense indoor PM2.5 and NO2 peaks inside apartments.',
    actionableSteps:
      'Switch on vented range hoods before lighting burners, cook on back burners, use pot lids, and prefer induction/electric kettles.',
  },
  {
    id: 'filter-maintenance',
    title: 'Filter Maintenance & Pre-Filter Care',
    evidence: 'Moderate Evidence',
    summary:
      'Clogged pre-filters reduce purifier airflow (CADR) by 30–50%, lowering room air exchange during prolonged winter smog weeks.',
    actionableSteps:
      'Vacuum washable mesh pre-filters outdoors every 2 weeks; NEVER wash paper-pleated HEPA elements unless manufacturer specifies.',
  },
  {
    id: 'houseplants-myth',
    title: 'Indoor Plant Myth-Busting (Air Filtration Reality)',
    evidence: 'Myth-Busted',
    summary:
      'Peer-reviewed reviews (e.g., Cummings & Waring 2019) demonstrate that potted houseplants remove indoor pollutants ~100–1,000x slower than normal building air exchange.',
    actionableSteps:
      'Enjoy houseplants for mental wellbeing and aesthetics, but NEVER rely on indoor plants to replace HEPA filtration or clean smoggy air.',
  },
];

const BASELINE_HAZARDS = [
  'Eliminated indoor tobacco / vaping smoke',
  'Stopped burning incense, dhoop, or scented candles on smog days',
  'Replaced dry broom sweeping with damp mopping',
  'Removed unvented kerosene/coal/wood heating indoors',
];

const ACTIVE_UPGRADES = [
  'Sealed exterior door & window gaps against winter smog drafts',
  'Running vented kitchen exhaust hood during every frying session',
  'Enforced outdoor shoe-off entryway mat policy',
  'Operating HEPA purifier or DIY MERV-13 box fan in sleeping room',
];

export function IndoorAirLabPage() {
  const { snapshot, familyProfile, advisory } = useAppContext();
  const [roomLengthM, setRoomLengthM] = useState(4.5);
  const [roomWidthM, setRoomWidthM] = useState(3.5);
  const [ceilingHeightM, setCeilingHeightM] = useState(2.8);
  const [checklist, setChecklist] = useState<IndoorChecklistState>(() => loadIndoorChecklist());

  const activeAqi = snapshot?.current?.usAqiInfo
    ? getActiveAqiInfo(
        familyProfile.preferredScale,
        snapshot.current.usAqiInfo,
        snapshot.current.cpcbAqiInfo
      )
    : null;

  const cadrMetrics = useMemo(() => {
    const safeL = Math.max(1, Math.min(25, roomLengthM || 4));
    const safeW = Math.max(1, Math.min(25, roomWidthM || 3));
    const safeH = Math.max(2, Math.min(6, ceilingHeightM || 2.8));
    const volumeM3 = Math.round(safeL * safeW * safeH * 10) / 10;
    const areaSqFt = Math.round(safeL * safeW * 10.764);
    const targetCadrM3h = Math.round(volumeM3 * 4.5); // 4.5 ACH for smog conditions
    const targetCfm = Math.round(targetCadrM3h * 0.5886);
    return { volumeM3, areaSqFt, targetCadrM3h, targetCfm };
  }, [roomLengthM, roomWidthM, ceilingHeightM]);

  const toggleHazard = (item: string) => {
    setChecklist((prev) => {
      const next: IndoorChecklistState = {
        ...prev,
        hazardsRemoved: prev.hazardsRemoved.includes(item)
          ? prev.hazardsRemoved.filter((i) => i !== item)
          : [...prev.hazardsRemoved, item],
      };
      saveIndoorChecklist(next);
      return next;
    });
  };

  const toggleUpgrade = (item: string) => {
    setChecklist((prev) => {
      const next: IndoorChecklistState = {
        ...prev,
        upgradesDone: prev.upgradesDone.includes(item)
          ? prev.upgradesDone.filter((i) => i !== item)
          : [...prev.upgradesDone, item],
      };
      saveIndoorChecklist(next);
      return next;
    });
  };

  const totalChecked = checklist.hazardsRemoved.length + checklist.upgradesDone.length;
  const totalItems = BASELINE_HAZARDS.length + ACTIVE_UPGRADES.length;
  const readinessPct = Math.round((totalChecked / totalItems) * 100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl flex items-center gap-2">
          <FlaskConical
            className="h-7 w-7 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          <span>Indoor Air Quality Lab</span>
        </h1>
        <p className="text-sm text-muted-foreground">
          Evidence-graded indoor smog defense, purifier sizing math, and household myth-busting.
        </p>
      </div>

      {/* Live Ventilation Advisor + Plant Myth Warning */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Alert variant={activeAqi && activeAqi.tier >= 4 ? 'warning' : 'info'}>
          <Wind className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <AlertTitle>
              Live Cross-Ventilation Guidance ({snapshot?.location.name ?? 'Active City'})
            </AlertTitle>
            <AlertDescription className="text-sm mt-1">
              {advisory?.indoorVentilationGuidance ??
                'Close windows during rush hours and ventilate only during low-AQI afternoon hours.'}
            </AlertDescription>
          </div>
        </Alert>

        <Alert variant="default">
          <Sprout className="h-5 w-5 shrink-0 mt-0.5 text-emerald-600" aria-hidden="true" />
          <div>
            <AlertTitle>Important Evidence Check: Houseplants Do Not Filter Smog</AlertTitle>
            <AlertDescription className="text-sm mt-1">
              Ordinary indoor plants cannot meaningfully clean PM2.5 or replace HEPA/MERV-13
              filtration or source control during winter smog episodes.
            </AlertDescription>
          </div>
        </Alert>
      </div>

      {/* HEPA Sizing Calculator + Before/After Checklist */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Fan className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              <span>HEPA / Corsi-Rosenthal Sizing Calculator</span>
            </CardTitle>
            <CardDescription>
              Targets 4.5 Air Changes per Hour (ACH) for severe smog rooms.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="room-length">Length (m)</Label>
                <Input
                  id="room-length"
                  type="number"
                  step="0.5"
                  min={1}
                  max={25}
                  value={roomLengthM}
                  onChange={(e) => setRoomLengthM(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="room-width">Width (m)</Label>
                <Input
                  id="room-width"
                  type="number"
                  step="0.5"
                  min={1}
                  max={25}
                  value={roomWidthM}
                  onChange={(e) => setRoomWidthM(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="room-height">Ceiling (m)</Label>
                <Input
                  id="room-height"
                  type="number"
                  step="0.1"
                  min={2}
                  max={6}
                  value={ceilingHeightM}
                  onChange={(e) => setCeilingHeightM(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                Recommended Purifier Capacity
              </p>
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-2xl font-bold tabular-nums">
                  {cadrMetrics.targetCadrM3h} m³/h CADR
                </span>
                <span className="font-mono text-sm font-semibold text-muted-foreground">
                  (~{cadrMetrics.targetCfm} CFM)
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Room volume: {cadrMetrics.volumeM3} m³ ({cadrMetrics.areaSqFt} sq ft). A $40 DIY box
                fan + MERV-13 filter cube typically delivers ~250–350 CFM (~420–590 m³/h) on Medium.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Before & After Indoor Improvement Checklist */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Home className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                  <span>Before &amp; After Indoor Improvement Checklist</span>
                </CardTitle>
                <CardDescription>
                  Track source elimination (“Before”) and active filtration/sealing (“After”).
                </CardDescription>
              </div>
              <Badge variant={readinessPct >= 75 ? 'emerald' : 'amber'}>
                {totalChecked}/{totalItems} Verified ({readinessPct}%)
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 text-xs">
            <div className="space-y-2">
              <p className="font-bold uppercase tracking-wider text-muted-foreground">
                Step 1: Source Elimination (Before)
              </p>
              {BASELINE_HAZARDS.map((item) => {
                const checked = checklist.hazardsRemoved.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleHazard(item)}
                    aria-pressed={checked}
                    className={`flex w-full items-start gap-2 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                      checked
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-border bg-card hover:bg-muted'
                    }`}
                  >
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 mt-0.5 ${
                        checked ? 'text-emerald-600' : 'text-muted-foreground/40'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <p className="font-bold uppercase tracking-wider text-muted-foreground">
                Step 2: Sealing &amp; Filtration (After)
              </p>
              {ACTIVE_UPGRADES.map((item) => {
                const checked = checklist.upgradesDone.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleUpgrade(item)}
                    aria-pressed={checked}
                    className={`flex w-full items-start gap-2 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                      checked
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-border bg-card hover:bg-muted'
                    }`}
                  >
                    <ShieldCheck
                      className={`h-4 w-4 shrink-0 mt-0.5 ${
                        checked ? 'text-emerald-600' : 'text-muted-foreground/40'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Evidence-Graded Indoor Lab Cards */}
      <section aria-labelledby="evidence-guides-heading" className="space-y-3">
        <h2 id="evidence-guides-heading" className="text-lg font-bold">
          Evidence-Graded Indoor Air Protocols
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {LAB_GUIDES.map((guide) => (
            <Card key={guide.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle as="h3" className="text-base">{guide.title}</CardTitle>
                  <Badge
                    variant={
                      guide.evidence === 'Strong Evidence'
                        ? 'emerald'
                        : guide.evidence === 'Moderate Evidence'
                          ? 'teal'
                          : 'danger'
                    }
                  >
                    {guide.evidence === 'Myth-Busted' ? (
                      <AlertCircle className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Info className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>{guide.evidence}</span>
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-xs leading-relaxed">
                <p className="text-muted-foreground">{guide.summary}</p>
                <div className="rounded-lg bg-muted/60 p-2.5 text-foreground">
                  <strong>Actionable Practice:</strong> {guide.actionableSteps}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
