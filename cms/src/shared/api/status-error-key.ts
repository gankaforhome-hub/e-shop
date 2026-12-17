/** Error keys every Server Action shares (each feature dictionary has a text for them). */
export type CommonErrorKey = 'forbidden' | 'tooManyRequests' | 'serverError';

const COMMON: Partial<Record<number, CommonErrorKey>> = {
  401: 'forbidden',
  403: 'forbidden',
  429: 'tooManyRequests',
};

/**
 * An API status → the error key a Server Action returns: the action's own statuses first
 * (`{ 404: 'notFound', 400: 'stale' }`), then the shared ones (401 / 403 → forbidden,
 * 429 → tooManyRequests), anything else → serverError.
 */
export function statusErrorKey<const K extends string = never>(
  status: number,
  own: Partial<Record<number, K>> = {},
): K | CommonErrorKey {
  return own[status] ?? COMMON[status] ?? 'serverError';
}
