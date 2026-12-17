'use client';

import { useEffect } from 'react';

/**
 * While `active`, closing the tab, reloading or leaving the CMS makes the browser ask first, so
 * unsaved changes are not lost by accident. Browsers show their own text. Links inside the CMS
 * (client navigation) are not covered: the App Router has no way to stop them.
 */
export function useLeaveWarning(active: boolean) {
  // Effect: subscribes to a browser event (external sync), only while there is something to lose
  useEffect(() => {
    if (!active) {
      return;
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [active]);
}
