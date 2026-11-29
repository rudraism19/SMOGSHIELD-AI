import { Bot, CalendarCheck2, CheckSquare, Clock, Coins, Sparkles, Square } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useAppContext } from '@/context/AppContext';
import { cn } from '@/lib/utils';

export function DailyRoutinePage() {
  const {
    advisory,
    snapshot,
    familyProfile,
    completedRoutineIds,
    toggleRoutineItem,
    setAssistantDraftPrompt,
  } = useAppContext();
  const navigate = useNavigate();

  if (!advisory || !snapshot) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">
        Loading forecast and personalized daily routine...
      </div>
    );
  }

  const totalCount = advisory.routine.length;
  const doneCount = advisory.routine.filter((r) => completedRoutineIds.includes(r.id)).length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl flex items-center gap-2">
            <CalendarCheck2
              className="h-7 w-7 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>Smart Daily Routine Generator</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Tailored to {snapshot.location.name}’s hourly smog curve, wind dispersion, and{' '}
            {familyProfile.householdName}’s budget ({familyProfile.budgetTier.replace('_', ' ')}).
          </p>
        </div>

        <Button
          type="button"
          variant="emerald"
          size="sm"
          onClick={() => {
            setAssistantDraftPrompt(
              `Customize today’s 6-slot smog survival schedule for my family (${familyProfile.workStyle}, commute: ${familyProfile.commuteType}) with practical indoor ideas.`
            );
            navigate('/assistant');
          }}
        >
          <Bot className="h-4 w-4" aria-hidden="true" />
          <span>Refine with AI</span>
        </Button>
      </div>

      {/* Completion Progress Bar */}
      <Card>
        <CardContent className="p-5 space-y-2.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold">
              Today’s Protection Checklist: {doneCount} of {totalCount} completed
            </span>
            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
              {pct}%
            </span>
          </div>
          <Progress value={pct} aria-label={`Daily routine completion ${pct}%`} />
          <p className="text-xs text-muted-foreground">
            Best forecast outdoor window today: <strong>{advisory.safestOutdoorWindow}</strong>
          </p>
        </CardContent>
      </Card>

      {/* 6 Routine Blocks — Each includes all 5 required parts */}
      <div className="grid gap-4 md:grid-cols-2">
        {advisory.routine.map((item) => {
          const isDone = completedRoutineIds.includes(item.id);
          return (
            <Card
              key={item.id}
              className={cn(
                'transition-colors',
                isDone && 'border-emerald-500/50 bg-emerald-50/40 dark:bg-emerald-950/20'
              )}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          item.safetyLevel === 'critical'
                            ? 'danger'
                            : item.safetyLevel === 'caution'
                              ? 'amber'
                              : 'emerald'
                        }
                      >
                        {item.safetyLevel === 'critical'
                          ? 'High Priority'
                          : item.safetyLevel === 'caution'
                            ? 'Precaution'
                            : 'Standard'}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs font-mono text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.whenToDoIt}
                      </span>
                    </div>
                    <CardTitle className="text-base">{item.slotTitle}</CardTitle>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleRoutineItem(item.id)}
                    aria-pressed={isDone}
                    aria-label={`Mark ${item.slotTitle} as ${isDone ? 'incomplete' : 'completed'}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold hover:bg-muted cursor-pointer shrink-0"
                  >
                    {isDone ? (
                      <>
                        <CheckSquare className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                        <span>Done</span>
                      </>
                    ) : (
                      <>
                        <Square className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                        <span>Complete</span>
                      </>
                    )}
                  </button>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 text-xs leading-relaxed">
                <div>
                  <p className="font-bold uppercase tracking-wider text-foreground">1. What to do</p>
                  <p className="mt-0.5 text-sm text-foreground">{item.whatToDo}</p>
                </div>

                <div>
                  <p className="font-bold uppercase tracking-wider text-muted-foreground">
                    2. Why to do it
                  </p>
                  <p className="mt-0.5 text-muted-foreground">{item.whyToDoIt}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <div className="rounded-xl bg-muted/60 p-2.5">
                    <p className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Expected Benefit
                    </p>
                    <p className="mt-0.5">{item.expectedBenefit}</p>
                  </div>
                  <div className="rounded-xl bg-muted/60 p-2.5">
                    <p className="font-bold text-teal-700 dark:text-teal-400 flex items-center gap-1">
                      <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                      Affordable Alternative
                    </p>
                    <p className="mt-0.5">{item.affordableAlternative}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
