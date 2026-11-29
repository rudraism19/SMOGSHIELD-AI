import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const alertVariants = cva(
  'relative w-full rounded-xl border p-4 text-sm flex gap-3 items-start',
  {
    variants: {
      variant: {
        default: 'bg-card border-border text-foreground',
        info: 'bg-teal-50/90 border-teal-300 text-teal-950 dark:bg-teal-950/40 dark:border-teal-700 dark:text-teal-100',
        warning:
          'bg-amber-50/95 border-amber-400 text-amber-950 dark:bg-amber-950/40 dark:border-amber-700 dark:text-amber-100',
        critical:
          'bg-red-50/95 border-red-400 text-red-950 dark:bg-red-950/45 dark:border-red-700 dark:text-red-100',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export function Alert({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>) {
  return <div role="status" className={cn(alertVariants({ variant }), className)} {...props} />;
}

export function AlertTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('font-semibold leading-snug', className)} {...props} />;
}

export function AlertDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('mt-1 text-xs leading-relaxed opacity-95', className)} {...props} />;
}
