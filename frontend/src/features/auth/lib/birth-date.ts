/** Age of digital consent for an own account (GDPR art. 8 default). */
export const MIN_AGE_YEARS = 16;
const MAX_AGE_YEARS = 120;

const BIRTH_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
/** What the customer types: `ДД.ММ.РРРР` / `DD.MM.YYYY`, in every locale. */
const DISPLAY_PATTERN = /^(\d{2})\.(\d{2})\.(\d{4})$/;

/**
 * Typing mask of the birth date field: digits only, dots after the day and the month
 * (`1505199` → `15.05.199`), at most 8 digits.
 */
export function formatBirthDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
    .filter(Boolean)
    .join('.');
}

/** `15.05.1990` → `1990-05-15`; ISO passes as is; anything else → `null`. */
export function toIsoBirthDate(value: string): string | null {
  if (BIRTH_DATE_PATTERN.test(value)) {
    return value;
  }
  const match = DISPLAY_PATTERN.exec(value);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : null;
}

/** `1990-05-15` (API) → `15.05.1990` (field); anything else → `''`. */
export function toDisplayBirthDate(iso: string | null | undefined): string {
  if (!iso || !BIRTH_DATE_PATTERN.test(iso)) {
    return '';
  }
  const [year, month, day] = iso.split('-');
  return `${day}.${month}.${year}`;
}

/** `YYYY-MM-DD` → local `Date` at midnight (calendar value); anything else → `undefined`. */
export function isoToLocalDate(iso: string | null): Date | undefined {
  if (!iso || !BIRTH_DATE_PATTERN.test(iso)) {
    return undefined;
  }
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1);
}

/** Local `Date` picked in the calendar → `15.05.1990` (field). */
export function toDisplayFromDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`;
}

/** `YYYY-MM-DD` of the same calendar day `years` years before `now` (UTC). */
const yearsAgo = (now: Date, years: number) =>
  new Date(
    Date.UTC(now.getUTCFullYear() - years, now.getUTCMonth(), now.getUTCDate()),
  )
    .toISOString()
    .slice(0, 10);

/**
 * Accepted range: `max` = the latest birthday of someone who is `MIN_AGE_YEARS` today
 * (no future dates, no younger customers), `min` = 120 years ago.
 */
export const getBirthDateBounds = (now: Date) => ({
  min: yearsAgo(now, MAX_AGE_YEARS),
  max: yearsAgo(now, MIN_AGE_YEARS),
});

export type BirthDateIssue = 'invalidBirthDate' | 'tooYoung';

/** `null` for a real calendar date inside the bounds; ISO strings compare chronologically. */
export function getBirthDateIssue(
  value: string,
  now = new Date(),
): BirthDateIssue | null {
  if (!BIRTH_DATE_PATTERN.test(value)) {
    return 'invalidBirthDate';
  }
  const date = new Date(`${value}T00:00:00Z`);
  // Rejects rolled-over dates such as 2001-02-30
  if (Number.isNaN(date.getTime()) || !date.toISOString().startsWith(value)) {
    return 'invalidBirthDate';
  }

  const { min, max } = getBirthDateBounds(now);
  if (value < min) {
    return 'invalidBirthDate';
  }
  return value > max ? 'tooYoung' : null;
}
