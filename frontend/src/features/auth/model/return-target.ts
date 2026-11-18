/** Where a guest came from: `?next=` (page to reopen) and `?favorite=` (SKU to save). Untrusted. */
export type ReturnTarget = { next?: unknown; favorite?: unknown };

/** Query keys of the auth pages that carry the `ReturnTarget` (see `routes.signInReturn`). */
const RETURN_KEYS = ['next', 'favorite'] as const;

/** The target of the current auth page; read on submit/click, so the pages stay static. */
export function readReturnTarget(): ReturnTarget {
  const search = new URLSearchParams(window.location.search);
  return { next: search.get('next'), favorite: search.get('favorite') };
}

/** `?next=…&favorite=…` of the current auth page (or `''`), to carry it to another auth step. */
export function getReturnQuery(): string {
  const current = new URLSearchParams(window.location.search);
  const kept = new URLSearchParams();
  RETURN_KEYS.forEach(key => {
    const value = current.get(key);
    if (value) {
      kept.set(key, value);
    }
  });
  const query = kept.toString();
  return query ? `?${query}` : '';
}
