import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { AqiBadgeVariant } from '@shared/types';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatPollutantValue(val: number | null, unit = 'µg/m³'): string {
  if (val === null || !Number.isFinite(val)) return 'Unavailable';
  return `${val} ${unit}`;
}

export function formatTimestamp(iso: string | null): string {
  if (!iso) return 'Unknown time';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isSafeHref(href: string | undefined): boolean {
  if (!href) return false;
  try {
    const url = new URL(href, window.location.origin);
    return url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export function getAqiVisualTokens(variant: AqiBadgeVariant): {
  bg: string;
  border: string;
  text: string;
  pill: string;
  dot: string;
  patternLabel: string;
} {
  switch (variant) {
    case 'good':
      return {
        bg: 'bg-emerald-50/90 dark:bg-emerald-950/40',
        border: 'border-emerald-300 dark:border-emerald-700',
        text: 'text-emerald-900 dark:text-emerald-200',
        pill: 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950',
        dot: 'bg-emerald-600',
        patternLabel: 'Tier 1 • Low Risk',
      };
    case 'moderate':
      return {
        bg: 'bg-lime-50/90 dark:bg-lime-950/35',
        border: 'border-lime-400 dark:border-lime-700',
        text: 'text-lime-950 dark:text-lime-200',
        pill: 'bg-lime-700 text-white dark:bg-lime-500 dark:text-lime-950',
        dot: 'bg-lime-600',
        patternLabel: 'Tier 2 • Guarded',
      };
    case 'sensitive':
      return {
        bg: 'bg-amber-50/95 dark:bg-amber-950/40',
        border: 'border-amber-400 border-dashed dark:border-amber-600',
        text: 'text-amber-950 dark:text-amber-200',
        pill: 'bg-amber-700 text-white dark:bg-amber-500 dark:text-amber-950',
        dot: 'bg-amber-600',
        patternLabel: 'Tier 3 • Sensitive Caution',
      };
    case 'unhealthy':
      return {
        bg: 'bg-orange-50/95 dark:bg-orange-950/40',
        border: 'border-orange-500 border-2 dark:border-orange-500',
        text: 'text-orange-950 dark:text-orange-200',
        pill: 'bg-orange-700 text-white dark:bg-orange-500 dark:text-orange-950',
        dot: 'bg-orange-600',
        patternLabel: 'Tier 4 • Unhealthy / Poor',
      };
    case 'very_unhealthy':
      return {
        bg: 'bg-rose-50/95 dark:bg-rose-950/45',
        border: 'border-rose-600 border-2 dark:border-rose-500',
        text: 'text-rose-950 dark:text-rose-200',
        pill: 'bg-rose-700 text-white dark:bg-rose-500 dark:text-rose-950',
        dot: 'bg-rose-600',
        patternLabel: 'Tier 5 • Very Poor Alert',
      };
    case 'hazardous':
      return {
        bg: 'bg-red-100/90 dark:bg-red-950/55',
        border: 'border-red-700 border-2 dark:border-red-500',
        text: 'text-red-950 dark:text-red-100',
        pill: 'bg-red-800 text-white dark:bg-red-600 dark:text-white',
        dot: 'bg-red-700',
        patternLabel: 'Tier 6 • Severe Emergency',
      };
  }
}
