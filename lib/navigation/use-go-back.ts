'use client';

import { useRouter } from 'next/navigation';
import { useCallback } from 'react';

/**
 * What a back button does: go back one page in the browser history, or, when this page was the first one opened
 * (a bookmark, a shared link, a refresh in a new tab), go to `fallbackHref` so the button is never a dead end.
 */
export function useGoBack(fallbackHref: string): () => void {
  const router = useRouter();
  return useCallback((): void => {
    if (window.history.length > 1) router.back();
    else router.push(fallbackHref);
  }, [router, fallbackHref]);
}
