//COMMENT the same rule as the storefront form (`features/auth/lib/birth-date.ts`)
export const MIN_AGE_YEARS = 16;
const MAX_AGE_YEARS = 120;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const yearsAgo = (now: Date, years: number) =>
  new Date(
    Date.UTC(now.getUTCFullYear() - years, now.getUTCMonth(), now.getUTCDate()),
  )
    .toISOString()
    .slice(0, 10);

/**
 * `YYYY-MM-DD` of a real calendar day, between 120 and `MIN_AGE_YEARS` years ago; ISO
 * strings compare chronologically. Rolled-over dates such as 2001-02-30 are refused.
 */
export function isAcceptedBirthDate(value: string, now = new Date()): boolean {
  if (!ISO_DATE.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || !date.toISOString().startsWith(value)) {
    return false;
  }
  return (
    value >= yearsAgo(now, MAX_AGE_YEARS) &&
    value <= yearsAgo(now, MIN_AGE_YEARS)
  );
}

/** `Date` (a DATE column, UTC midnight) → `YYYY-MM-DD`. */
export const toIsoDate = (date: Date | null): string | null =>
  date ? date.toISOString().slice(0, 10) : null;
