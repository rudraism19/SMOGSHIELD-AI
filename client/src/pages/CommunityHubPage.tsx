import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Megaphone,
  Send,
  Share2,
  Users2,
} from 'lucide-react';
import { getActiveAqiInfo } from '@shared/aqiScales';
import { SUSTAINABLE_ALTERNATIVES } from '@shared/constants';
import type { CommunityActionLog, CommunityChallenge } from '@shared/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAppContext } from '@/context/AppContext';
import { apiClient } from '@/lib/api';

export function CommunityHubPage() {
  const { location, snapshot, familyProfile, completedRoutineIds, adoptedHabits, advisory } =
    useAppContext();

  const [challenges, setChallenges] = useState<CommunityChallenge[]>([]);
  const [logs, setLogs] = useState<CommunityActionLog[]>([]);
  const [persistenceMode, setPersistenceMode] = useState<'supabase' | 'demo_local'>('demo_local');
  const [loading, setLoading] = useState(true);
  const [joinedChallengeIds, setJoinedChallengeIds] = useState<string[]>([]);

  const [actionType, setActionType] = useState('Used metro rail / carpool instead of solo car');
  const [category, setCategory] = useState<CommunityActionLog['category']>('transport');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [copiedCard, setCopiedCard] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient
      .getCommunityOverview()
      .then((res) => {
        if (!active) return;
        setChallenges(res.challenges);
        setLogs(res.recentLogs);
        setPersistenceMode(res.persistenceMode);
      })
      .catch(() => {
        // Handled cleanly with empty state
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeAqi = snapshot?.current?.usAqiInfo
    ? getActiveAqiInfo(
        familyProfile.preferredScale,
        snapshot.current.usAqiInfo,
        snapshot.current.cpcbAqiInfo
      )
    : null;

  const collectiveEstimate = useMemo(() => {
    const minSum = logs.reduce((acc, l) => acc + l.estimatedCo2KgRange[0], 0);
    const maxSum = logs.reduce((acc, l) => acc + l.estimatedCo2KgRange[1], 0);
    return {
      min: Math.round(minSum * 10) / 10,
      max: Math.round(maxSum * 10) / 10,
    };
  }, [logs]);

  const leaderboard = useMemo(() => {
    const map = new Map<string, { household: string; actions: number; isDemo: boolean }>();
    for (const log of logs) {
      const existing = map.get(log.householdName) ?? {
        household: log.householdName,
        actions: 0,
        isDemo: log.isDemoData,
      };
      existing.actions += 1;
      map.set(log.householdName, existing);
    }
    if (completedRoutineIds.length + adoptedHabits.length > 0) {
      const localCount = completedRoutineIds.length + adoptedHabits.length;
      const cur = map.get(familyProfile.householdName) ?? {
        household: familyProfile.householdName,
        actions: 0,
        isDemo: false,
      };
      cur.actions += localCount;
      map.set(familyProfile.householdName, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.actions - a.actions);
  }, [logs, completedRoutineIds.length, adoptedHabits.length, familyProfile.householdName]);

  const handleLogAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (actionType.trim().length < 4 || submitting) return;
    setSubmitting(true);
    setSubmitMessage(null);
    try {
      const matchedAlt = SUSTAINABLE_ALTERNATIVES.find((a) => adoptedHabits.includes(a.id));
      const res = await apiClient.postCommunityAction({
        householdName: familyProfile.householdName,
        actionType: actionType.trim(),
        category,
        estimatedCo2KgMin: matchedAlt ? 1.0 : 0.6,
        estimatedCo2KgMax: matchedAlt ? 2.8 : 1.9,
        note: note.trim(),
      });
      setLogs((prev) => [res.log, ...prev]);
      setNote('');
      setSubmitMessage(
        res.persistedTo === 'supabase'
          ? 'Action saved to community database.'
          : 'Action logged locally in this session (clearly tagged as non-demo household entry).'
      );
    } catch (err) {
      setSubmitMessage(err instanceof Error ? err.message : 'Unable to submit action.');
    } finally {
      setSubmitting(false);
    }
  };

  const shareCardText = `SmogShield Clean-Air Card — ${location.name}, ${location.country}
Active ${activeAqi?.scale === 'CPCB_NAQI' ? 'CPCB NAQI' : 'US AQI'}: ${activeAqi?.value ?? 'N/A'} (${activeAqi?.category ?? 'Unavailable'})
Best Outdoor Window: ${advisory?.safestOutdoorWindow ?? 'Mid-afternoon'}
Household Action: ${familyProfile.householdName} completed ${completedRoutineIds.length} clean-air steps & adopted ${adoptedHabits.length} low-emission habits today!`;

  const handleCopyShareCard = async () => {
    try {
      await navigator.clipboard.writeText(shareCardText);
      setCopiedCard(true);
      window.setTimeout(() => setCopiedCard(false), 2500);
    } catch {
      setCopiedCard(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl flex items-center gap-2">
            <Users2
              className="h-7 w-7 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>Community Impact Hub</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Neighborhood clean-air challenges, verified household pledges, and shareable advisory cards.
          </p>
        </div>

        <Badge variant={persistenceMode === 'supabase' ? 'emerald' : 'amber'}>
          {persistenceMode === 'supabase'
            ? 'Supabase Persistent Community'
            : 'Demo Community Feed + Local Actions'}
        </Badge>
      </div>

      <Alert variant="warning">
        <Megaphone className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <AlertTitle>Demo Community Data Notice</AlertTitle>
          <AlertDescription className="text-xs">
            Sample neighborhood challenges and baseline entries marked <strong>(Demo)</strong> are
            illustrative placeholders. Your own logged household actions and completed routines are
            tracked transparently without claiming exact unverified carbon offsets.
          </AlertDescription>
        </div>
      </Alert>

      {/* Household Progress + Shareable Card */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-base">Household Sustainability Snapshot</CardTitle>
            <CardDescription>
              Measurable participation from {familyProfile.householdName}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-muted/60 p-3">
              <p className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                {completedRoutineIds.length}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">Routine Steps Today</p>
            </div>
            <div className="rounded-xl bg-muted/60 p-3">
              <p className="font-mono text-2xl font-bold text-teal-700 dark:text-teal-400">
                {adoptedHabits.length}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">Adopted Low-Emission Habits</p>
            </div>
            <div className="rounded-xl bg-muted/60 p-3">
              <p className="font-mono text-lg font-bold">
                {collectiveEstimate.min}–{collectiveEstimate.max} kg
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Est. Collective CO2e Range (Demo+User)
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6 border-emerald-500/40 bg-gradient-to-br from-emerald-500/10 to-card">
          <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Share2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>Shareable Clean-Air Action Card</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Copy and share factual air guidance with your school or apartment group.
              </CardDescription>
            </div>
            <Button type="button" size="sm" variant="emerald" onClick={() => void handleCopyShareCard()}>
              {copiedCard ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy Card</span>
                </>
              )}
            </Button>
          </CardHeader>
          <CardContent>
            <pre className="whitespace-pre-wrap rounded-xl border border-border bg-card p-3 font-sans text-xs leading-relaxed">
              {shareCardText}
            </pre>
          </CardContent>
        </Card>
      </div>

      {/* Challenges Grid */}
      <section aria-labelledby="challenges-heading" className="space-y-3">
        <h2 id="challenges-heading" className="text-lg font-bold">
          Local Clean-Air Challenges
        </h2>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading community challenges...</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {challenges.map((c) => {
              const joined = joinedChallengeIds.includes(c.id);
              const pct = Math.min(100, Math.round((c.completedActions / c.targetActions) * 100));
              return (
                <Card key={c.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Badge variant="amber" className="mb-1">
                          Demo Challenge
                        </Badge>
                        <CardTitle as="h3" className="text-base">{c.title}</CardTitle>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant={joined ? 'emerald' : 'outline'}
                        onClick={() =>
                          setJoinedChallengeIds((prev) =>
                            prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                          )
                        }
                      >
                        {joined ? 'Joined' : 'Join Pledge'}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <p className="text-muted-foreground leading-relaxed">{c.description}</p>
                    <Progress value={pct} aria-label={`${c.title} progress ${pct}%`} />
                    <div className="flex justify-between text-muted-foreground">
                      <span>{c.participantsCount + (joined ? 1 : 0)} participating households</span>
                      <span className="font-mono">
                        {c.completedActions}/{c.targetActions} {c.unitLabel}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Log Action Form + Leaderboard */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-base">Log a Clean-Air Action</CardTitle>
            <CardDescription>
              Contribute measurable actions from your household to inspire neighborhood participation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogAction} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="comm-category">Category</Label>
                <Select
                  value={category}
                  onValueChange={(v) => setCategory(v as CommunityActionLog['category'])}
                >
                  <SelectTrigger id="comm-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="transport">Low-Emission Transport / Carpool</SelectItem>
                    <SelectItem value="zero_burning">Zero Leaf / Waste Burning</SelectItem>
                    <SelectItem value="household_energy">Clean Indoor / Energy Practice</SelectItem>
                    <SelectItem value="awareness">Community Awareness Share</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="comm-action">Action Description</Label>
                <Input
                  id="comm-action"
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value)}
                  maxLength={140}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="comm-note">Context Note (Optional)</Label>
                <Input
                  id="comm-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Avoided morning school-zone engine idling"
                  maxLength={200}
                />
              </div>
              <Button type="submit" variant="emerald" disabled={submitting} className="w-full">
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? 'Logging...' : 'Log Household Action'}</span>
              </Button>
              {submitMessage && (
                <p className="text-xs text-emerald-700 dark:text-emerald-400" role="status">
                  {submitMessage}
                </p>
              )}
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Award className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              <span>Community Action Leaderboard &amp; Recent Feed</span>
            </CardTitle>
            <CardDescription>
              Ranked by verified logged action counts — focused on participation, not competing claims.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {leaderboard.slice(0, 5).map((entry, idx) => (
                <div
                  key={entry.household}
                  className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                      #{idx + 1}
                    </span>
                    <span className="font-semibold">{entry.household}</span>
                    {entry.isDemo && <Badge variant="amber">Demo</Badge>}
                  </div>
                  <span className="font-mono font-semibold">{entry.actions} actions</span>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-border max-h-52 overflow-y-auto">
              {logs.slice(0, 6).map((log) => (
                <div key={log.id} className="rounded-xl bg-muted/50 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{log.householdName}</span>
                    <Badge variant={log.isDemoData ? 'amber' : 'emerald'}>
                      {log.isDemoData ? 'Demo Sample' : 'Household Log'}
                    </Badge>
                  </div>
                  <p className="mt-1">{log.actionType}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
