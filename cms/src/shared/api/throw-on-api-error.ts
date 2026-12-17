import { type ApiRequestResult } from './api-client';

/**
 * Page reads: an unexpected API failure throws, so the error boundary shows the 500 page. 401 / 403
 * pass, the page shows its "no access" state for them; `null` (a read the role skips) passes too.
 * Answers a page turns into a 404 (`notFound()`) are checked before this.
 */
export function throwOnApiError(
  label: string,
  ...results: (ApiRequestResult<unknown> | null)[]
): void {
  for (const result of results) {
    if (
      result &&
      !result.ok &&
      result.status !== 401 &&
      result.status !== 403
    ) {
      throw new Error(`${label} failed with ${result.status}`);
    }
  }
}
