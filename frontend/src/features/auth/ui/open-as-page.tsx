'use client';

import { useLayoutEffect } from 'react';

/**
 * An intercepted `/sign-in` / `/sign-up` that is not a shop action (e.g. the account icon of a
 * guest, whose `/account` redirects here): reload the same URL, so it renders as the full page
 * instead of a modal over a half-rendered page. An imperative navigation, hence the effect.
 */
export function OpenAsPage() {
  useLayoutEffect(() => {
    window.location.replace(window.location.href);
  }, []);

  return null;
}
