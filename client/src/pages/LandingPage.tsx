import { motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Bell,
  Bot,
  CalendarCheck2,
  FlaskConical,
  Leaf,
  ShieldCheck,
  Users,
  Users2,
  Wind,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getActiveAqiInfo } from '@shared/aqiScales';
import { AqiStatusBadge } from '@/components/shared/AqiStatusBadge';
import { LocationPicker } from '@/components/shared/LocationPicker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAppContext } from '@/context/AppContext';
import { formatPollutantValue, formatTimestamp, getAqiVisualTokens } from '@/lib/utils';

const MODULES = [
  {
    to: '/dashboard',
    title: 'Intelligent Dashboard',
    description: 'Live AQI, PM2.5/PM10/gases, winter inversion risk, 24h & 7-day forecasts.',
    icon: Activity,
  },
  {
    to: '/assistant',
    title: 'SmogShield AI Assistant',
    description: 'Gemini-powered family advisor grounded in verified telemetry & safety rules.',
    icon: Bot,
  },
  {
    to: '/family',
    title: 'Family Protection',
    description: 'Tailored guidance for children, elderly parents, commuters, and budget tiers.',
    icon: Users,
  },
  {
    to: '/routine',
    title: 'Smart Daily Routine',
    description: 'Hour-by-hour smog survival schedule with affordable alternatives.',
    icon: CalendarCheck2,
  },
  {
    to: '/indoor-lab',
    title: 'Indoor Air Lab',
    description: 'HEPA sizing, ventilation timing, combustion control & plant myth-busting.',
    icon: FlaskConical,
  },
  {
    to: '/alternatives',
    title: 'Low-Emission Finder',
    description: 'Transport & clean household energy comparisons with transparent estimates.',
    icon: Leaf,
  },
  {
    to: '/community',
    title: 'Community Hub',
    description: 'Neighborhood clean-air challenges, action logs & shareable advisory cards.',
    icon: Users2,
  },
  {
    to: '/alerts',
    title: 'Smart Alerts & Settings',
    description: 'Threshold alerts from verified live readings plus privacy & theme controls.',
    icon: Bell,
  },
];

export function LandingPage() {
  const { location, snapshot, loadingSnapshot, familyProfile, advisory } = useAppContext();

  const activeAqi = snapshot?.current?.usAqiInfo
    ? getActiveAqiInfo(
        familyProfile.preferredScale,
        snapshot.current.usAqiInfo,
        snapshot.current.cpcbAqiInfo
      )
    : null;
  const visual = activeAqi ? getAqiVisualTokens(activeAqi.badgeVariant) : null;

  return (
    <div className="space-y-10 pb-8">
      {/* Hero Section */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden rounded-3xl border border-emerald-900/20 bg-gradient-to-br from-[#0B2E22] via-[#103D2D] to-[#0E4D45] p-6 text-white shadow-xl sm:p-10"
      >
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-200">
              <ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              <span>5-Layer Hybrid Environmental Intelligence</span>
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-5xl leading-[1.1]">
              Navigate Severe Winter Smog with Verified Science &amp; Family-First AI
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-emerald-100/90 sm:text-base">
              SmogShield AI combines real-time Open-Meteo pollution telemetry, deterministic WHO
              and Indian CPCB safety thresholds, and Gemini reasoning to help families time
              outdoor windows, purify indoor air on any budget, and cut everyday emissions.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Button asChild size="lg" variant="emerald">
                <Link to="/dashboard">
                  <span>Open Live Dashboard</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-emerald-300/40 bg-white/10 text-white hover:bg-white/20"
              >
                <Link to="/assistant">
                  <Bot className="h-4 w-4" aria-hidden="true" />
                  <span>Ask SmogShield AI</span>
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="ghost"
                className="text-emerald-100 hover:bg-white/10 hover:text-white"
              >
                <Link to="/family">Configure Family Profile</Link>
              </Button>
            </div>
          </div>

          {/* Live Telemetry Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-black/25 p-5 backdrop-blur-md space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-emerald-300">
                    Active Monitoring Station
                  </p>
                  <p className="font-display text-lg font-bold text-white">
                    {location.name}, {location.country}
                  </p>
                </div>
                <Badge
                  variant={snapshot?.isDemoData ? 'amber' : 'emerald'}
                  className="shrink-0"
                >
                  {snapshot?.isDemoData ? 'Demo Fallback' : 'Live Open-Meteo'}
                </Badge>
              </div>

              {loadingSnapshot || !snapshot || !activeAqi || !visual ? (
                <div className="space-y-2 py-6 text-sm text-emerald-100/80">
                  Loading live air quality telemetry...
                </div>
              ) : (
                <>
                  <div className="flex items-end justify-between gap-4 border-y border-white/10 py-4">
                    <div>
                      <p className="text-xs text-emerald-200">{activeAqi.scaleLabel}</p>
                      <p className="font-mono text-4xl font-bold tabular-nums text-white">
                        {activeAqi.value ?? 'N/A'}
                      </p>
                    </div>
                    <div className="text-right space-y-1.5">
                      <AqiStatusBadge info={activeAqi} />
                      <p className="text-xs text-emerald-100/80">
                        PM2.5: {formatPollutantValue(snapshot.current.pollutants.pm25)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-white/10 p-3">
                      <p className="text-emerald-200">Best Outdoor Window</p>
                      <p className="mt-0.5 font-semibold text-white">
                        {advisory?.safestOutdoorWindow ?? 'Calculating...'}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/10 p-3">
                      <p className="text-emerald-200 flex items-center gap-1">
                        <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                        Inversion Risk
                      </p>
                      <p className="mt-0.5 font-semibold capitalize text-white">
                        {snapshot.current.weather.inversionRisk} ({snapshot.current.weather.windSpeedKmh ?? '—'} km/h)
                      </p>
                    </div>
                  </div>

                  <p className="text-[11px] text-emerald-100/75">
                    Updated: {formatTimestamp(snapshot.readingTime)} • Never mixes US AQI, CPCB NAQI, or raw µg/m³
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </motion.section>

      {/* Instant City Switcher */}
      <section aria-labelledby="landing-location-heading" className="space-y-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="landing-location-heading" className="text-lg font-bold">
              Select Any City Worldwide
            </h2>
            <p className="text-sm text-muted-foreground">
              Search globally or use optional browser geolocation — precise location is never required.
            </p>
          </div>
        </div>
        <LocationPicker />
      </section>

      {/* 5-Layer Architecture Strip */}
      <section aria-labelledby="architecture-heading" className="space-y-4">
        <div>
          <h2 id="architecture-heading" className="text-xl font-bold">
            Why SmogShield AI Never Hallucinates Safety Advice
          </h2>
          <p className="text-sm text-muted-foreground">
            Safety-critical thresholds are enforced deterministically before and after Gemini generates natural-language explanations.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ['Layer 1', 'Open-Meteo Telemetry', 'Real-time CAMS pollutants & weather with explicit demo labeling when offline.'],
            ['Layer 2', 'Deterministic Safety Rules', 'WHO 2021, US EPA & Indian CPCB NAQI severity rules enforced in code.'],
            ['Layer 3', 'Family Personalization', 'Children, elderly, commute mode, and zero-to-moderate budget matching.'],
            ['Layer 4', 'Gemini AI Reasoning', 'Context-grounded explanations & budget alternatives via server abstraction.'],
            ['Layer 5', 'Response Validation', 'Output sanitizer & automatic safety override guardrails before rendering.'],
          ].map(([layer, title, desc]) => (
            <Card key={layer} className="bg-card">
              <CardHeader className="pb-2">
                <span className="font-mono text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400">
                  {layer}
                </span>
                <CardTitle as="h3" className="text-base">{title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs leading-relaxed text-muted-foreground">{desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* All Platform Modules */}
      <section aria-labelledby="modules-heading" className="space-y-4">
        <div>
          <h2 id="modules-heading" className="text-xl font-bold">
            Complete Survival &amp; Emission-Reduction Suite
          </h2>
          <p className="text-sm text-muted-foreground">
            Every module works interactively with your chosen location and household profile.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.to}
                to={mod.to}
                className="group rounded-2xl border border-border bg-card p-5 transition-all hover:border-emerald-500/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-base font-bold group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                  {mod.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {mod.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
