import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  Siren,
} from 'lucide-react';
import type { AqiCategoryInfo } from '@shared/types';
import { cn, getAqiVisualTokens } from '@/lib/utils';

const TIER_ICONS = {
  0: Info,
  1: CheckCircle2,
  2: Info,
  3: AlertTriangle,
  4: ShieldAlert,
  5: AlertOctagon,
  6: Siren,
} as const;

export function AqiStatusBadge({
  info,
  compact = false,
  className,
}: {
  info: AqiCategoryInfo;
  compact?: boolean;
  className?: string;
}) {
  const tokens = getAqiVisualTokens(info.badgeVariant);
  const Icon = TIER_ICONS[info.tier] ?? Info;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-tight',
        tokens.pill,
        className
      )}
      aria-label={`${info.scaleLabel}: ${info.value ?? 'Unavailable'}, ${info.severityLabel}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{info.category}</span>
      {!compact && info.tier > 0 && (
        <span className="opacity-90 font-mono text-[11px]">({info.tier}/6)</span>
      )}
    </span>
  );
}
