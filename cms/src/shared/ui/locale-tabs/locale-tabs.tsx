'use client';

import { Segmented, segmentedItemVariants } from '@/shared/ui/segmented';

interface LocaleTabsProps<L extends string> {
  locales: readonly L[];
  value: L;
  onChange: (locale: L) => void;
  /** The tab text: "Українська", "English" */
  labelOf: (locale: L) => string;
  /** A red dot on the tab of a language with invalid fields */
  hasError?: (locale: L) => boolean;
  /** Names the group for screen readers: "Language" */
  label: string;
}

/**
 * The uk / en switch above a form's texts. Every language's fields stay mounted (hidden), so the
 * form keeps all values; a dot marks the languages with errors.
 */
export function LocaleTabs<L extends string>({
  locales,
  value,
  onChange,
  labelOf,
  hasError,
  label,
}: LocaleTabsProps<L>) {
  return (
    <Segmented aria-label={label}>
      {locales.map(item => (
        <button
          key={item}
          type="button"
          aria-pressed={value === item}
          onClick={() => onChange(item)}
          className={segmentedItemVariants({ active: value === item })}
        >
          {labelOf(item)}
          {hasError?.(item) ? (
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-destructive"
            />
          ) : null}
        </button>
      ))}
    </Segmented>
  );
}

/** The first language with invalid fields: hidden fields can't take focus, so the form shows it. */
export function findLocaleWithErrors<L extends string>(
  locales: readonly L[],
  errors: Partial<Record<L, unknown>> | undefined,
): L | undefined {
  return locales.find(locale => errors?.[locale]);
}
