import React, { useState } from 'react';
import {
  Bike,
  CheckCircle2,
  HeartHandshake,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SAFETY_DISCLAIMER } from '@shared/constants';
import type { ActivityLevel, BudgetTier, CommuteType, FamilyProfile, WorkStyle } from '@shared/types';
import { familyProfileSchema } from '@shared/validation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useAppContext } from '@/context/AppContext';

export function FamilyProfilePage() {
  const { familyProfile, updateFamilyProfile, advisory, snapshot, setAssistantDraftPrompt } =
    useAppContext();
  const navigate = useNavigate();

  const [form, setForm] = useState<FamilyProfile>(familyProfile);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const updateCounts = (field: 'childrenCount' | 'adultsCount' | 'elderlyCount', value: number) => {
    const clamped = Math.max(0, Math.min(15, Number.isFinite(value) ? value : 0));
    const next = { ...form, [field]: clamped };
    next.membersCount = Math.max(1, next.childrenCount + next.adultsCount + next.elderlyCount);
    setForm(next);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    const parsed = familyProfileSchema.safeParse(form);
    if (!parsed.success) {
      setValidationError('Please check household details: name and member counts must be valid.');
      return;
    }
    updateFamilyProfile(parsed.data);
    setSavedNotice('Family protection profile saved and applied across Dashboard, Routine, and AI Assistant.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl flex items-center gap-2">
            <Users className="h-7 w-7 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>Personalized Family Protection</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Customize household composition, commute mode, and budget to tailor smog survival and emission guidance.
          </p>
        </div>
        <Badge variant="emerald">Stored Locally on Your Device</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profile Form */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-lg">Household Profile Configuration</CardTitle>
            <CardDescription>
              Used directly by the deterministic safety engine and SmogShield AI.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="household-name">Household Name</Label>
                <Input
                  id="household-name"
                  value={form.householdName}
                  onChange={(e) => setForm({ ...form, householdName: e.target.value })}
                  required
                  maxLength={80}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="children-count">Children</Label>
                  <Input
                    id="children-count"
                    type="number"
                    min={0}
                    max={15}
                    value={form.childrenCount}
                    onChange={(e) => updateCounts('childrenCount', Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="adults-count">Adults</Label>
                  <Input
                    id="adults-count"
                    type="number"
                    min={0}
                    max={15}
                    value={form.adultsCount}
                    onChange={(e) => updateCounts('adultsCount', Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="elderly-count">Elderly (65+)</Label>
                  <Input
                    id="elderly-count"
                    type="number"
                    min={0}
                    max={15}
                    value={form.elderlyCount}
                    onChange={(e) => updateCounts('elderlyCount', Number(e.target.value))}
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Total household members: <strong>{form.membersCount}</strong>
              </p>

              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 p-3">
                <div className="space-y-0.5 pr-3">
                  <Label htmlFor="sensitivity-toggle">Extra Air-Sensitivity Precaution</Label>
                  <p className="text-xs text-muted-foreground">
                    Applies stricter sensitive-group thresholds without diagnosing any medical condition.
                  </p>
                </div>
                <Switch
                  id="sensitivity-toggle"
                  checked={form.hasRespiratorySensitivity}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, hasRespiratorySensitivity: checked })
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="activity-select">Activity Level</Label>
                  <Select
                    value={form.activityLevel}
                    onValueChange={(v) => setForm({ ...form, activityLevel: v as ActivityLevel })}
                  >
                    <SelectTrigger id="activity-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sedentary">Low / Mostly Indoor</SelectItem>
                      <SelectItem value="moderate">Moderate Daily Walks</SelectItem>
                      <SelectItem value="high">Active / Regular Sports</SelectItem>
                      <SelectItem value="outdoor_athlete">Outdoor Runner / Athlete</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="commute-select">Primary Commute Mode</Label>
                  <Select
                    value={form.commuteType}
                    onValueChange={(v) => setForm({ ...form, commuteType: v as CommuteType })}
                  >
                    <SelectTrigger id="commute-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public_transit">Metro / Public Transit</SelectItem>
                      <SelectItem value="walking">Walking</SelectItem>
                      <SelectItem value="cycling">Cycling</SelectItem>
                      <SelectItem value="two_wheeler">Two-Wheeler / Scooter</SelectItem>
                      <SelectItem value="carpool">Shared Carpool</SelectItem>
                      <SelectItem value="private_car">Private Car</SelectItem>
                      <SelectItem value="ev">Electric Vehicle</SelectItem>
                      <SelectItem value="remote">Remote / No Daily Commute</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="work-select">Work / School Schedule</Label>
                  <Select
                    value={form.workStyle}
                    onValueChange={(v) => setForm({ ...form, workStyle: v as WorkStyle })}
                  >
                    <SelectTrigger id="work-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="office_school">Daily Office / School</SelectItem>
                      <SelectItem value="hybrid">Hybrid (2–3 Days In-Person)</SelectItem>
                      <SelectItem value="wfh">Work / Study From Home</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="budget-select">Air Improvement Budget</Label>
                  <Select
                    value={form.budgetTier}
                    onValueChange={(v) => setForm({ ...form, budgetTier: v as BudgetTier })}
                  >
                    <SelectTrigger id="budget-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="zero_cost">$0 / Behavioral &amp; Free Steps</SelectItem>
                      <SelectItem value="low_budget">Low ($20–$80 DIY / Masks / Seals)</SelectItem>
                      <SelectItem value="moderate_budget">Moderate ($80–$300 HEPA Purifier)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="indoor-activities">Preferred Indoor Activities (comma-separated)</Label>
                <Input
                  id="indoor-activities"
                  value={form.preferredIndoorActivities.join(', ')}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      preferredIndoorActivities: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .slice(0, 10),
                    })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="outdoor-activities">Preferred Outdoor Activities (comma-separated)</Label>
                <Input
                  id="outdoor-activities"
                  value={form.preferredOutdoorActivities.join(', ')}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      preferredOutdoorActivities: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .slice(0, 10),
                    })
                  }
                />
              </div>

              {validationError && (
                <Alert variant="critical">
                  <AlertTitle>Validation Error</AlertTitle>
                  <AlertDescription>{validationError}</AlertDescription>
                </Alert>
              )}

              {savedNotice && (
                <Alert variant="info">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <AlertDescription className="mt-0">{savedNotice}</AlertDescription>
                </Alert>
              )}

              <Button type="submit" variant="emerald" className="w-full">
                Save &amp; Update Protection Plan
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Live Tailored Protection Plan */}
        <div className="lg:col-span-6 space-y-4">
          <Card className="border-emerald-500/30">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                <span>
                  Active Protection Plan ({snapshot?.location.name ?? 'Selected City'})
                </span>
              </CardTitle>
              <CardDescription>
                {advisory?.headline ?? 'Loading protection plan...'}
              </CardDescription>
            </CardHeader>
            {advisory && (
              <CardContent className="space-y-4">
                <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-1">
                  <p className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400">
                    Children &amp; Young Learners
                  </p>
                  <p className="text-sm leading-relaxed">{advisory.childrenGuidance}</p>
                </div>

                <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-1">
                  <p className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Elderly &amp; Sensitive Adults</span>
                  </p>
                  <p className="text-sm leading-relaxed">{advisory.elderlyGuidance}</p>
                </div>

                <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-1">
                  <p className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <Bike className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Commute &amp; Route Adjustment</span>
                  </p>
                  <p className="text-sm leading-relaxed">{advisory.commuteGuidance}</p>
                </div>

                <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-1">
                  <p className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400">
                    Mask &amp; Ventilation Rule
                  </p>
                  <p className="text-sm leading-relaxed">{advisory.maskGuidance}</p>
                  <p className="text-xs text-muted-foreground pt-1">
                    {advisory.indoorVentilationGuidance}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setAssistantDraftPrompt(
                      `Based on my saved family profile (${familyProfile.childrenCount} children, ${familyProfile.elderlyCount} elderly, ${familyProfile.commuteType}, ${familyProfile.budgetTier}), what are our top 3 priorities today?`
                    );
                    navigate('/assistant');
                  }}
                >
                  Ask SmogShield AI for Deeper Family Plan
                </Button>
              </CardContent>
            )}
          </Card>

          <p className="text-xs text-muted-foreground leading-relaxed">
            <strong>Non-Diagnostic Notice:</strong> {SAFETY_DISCLAIMER}
          </p>
        </div>
      </div>
    </div>
  );
}
