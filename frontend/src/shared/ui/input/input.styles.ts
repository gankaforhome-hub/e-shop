import { cn } from '@/shared/lib/utils';

// One look for every text field (input, select, textarea, date, phone): 50px tall with one line,
// 16px text on every viewport (smaller text makes iOS zoom on focus), hairline border, soft focus ring.
export const inputBaseClasses = cn(
  'border-input bg-background text-foreground font-caption w-full rounded-md border px-4 py-3 text-base leading-6',
  'placeholder:text-muted-foreground/80 duration-(--dur-fast) ease-subtle outline-none transition-[border-color,box-shadow]',
  'hover:border-foreground/40 focus:border-foreground-emphasis focus:ring-ring/15 focus:ring-3',
  'disabled:hover:border-input disabled:cursor-not-allowed disabled:opacity-60',
  // Native date picker icon: quiet until hovered
  '[&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-50 [&::-webkit-calendar-picker-indicator]:hover:opacity-100',
);

export const getInputClasses = (hasError?: boolean, className?: string) => {
  return cn(
    inputBaseClasses,
    hasError &&
      'border-accent-border hover:border-accent-border focus:border-accent-border focus:ring-accent-border/15',
    className,
  );
};
