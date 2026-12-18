import { useEffect, useMemo, useState } from 'react';
import { selectView, useMail } from '@/core/mailStore';
import type { Thread } from '@/core/types';
import { useUi } from '@/core/uiStore';

/** The emails in the current view, in display order. Gallery and Stream share this list. */
export function useGalleryList(): Thread[] {
  const threads = useMail((s) => s.threads);
  const view = useUi((s) => s.view);
  // Re-check once a minute so snoozed mail comes back on time.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => selectView(threads, view), [threads, view, tick]);
}
