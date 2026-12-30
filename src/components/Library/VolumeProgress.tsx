'use client';

import { useMemo } from 'react';
import { useProfile } from '@/components/ProfileProvider';
import { useFetch } from '@/hooks/useFetch';
import { apiUrl } from '@/lib/basePath';
import { toProgressMap, type ProgressMap } from '@/lib/reading-status';
import type { ProgressEntry } from '@/types';

/**
 * The active profile's progress. `initial` is what the server rendered with, so
 * the page is right on first paint; the fetch then replaces it, which matters
 * when the browser restores an older copy of the page after reading.
 */
export function useVolumeProgress(initial: ProgressEntry[] = []): ProgressMap {
  const { profile } = useProfile();
  const url = profile ? apiUrl(`/api/progress?profileId=${profile.id}`) : null;
  const { data } = useFetch<ProgressEntry[]>(url);

  return useMemo(() => toProgressMap(data ?? initial), [data, initial]);
}
