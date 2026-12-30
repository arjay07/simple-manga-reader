import { cookies } from 'next/headers';
import { getProgressForProfile } from './db-queries';
import type { ProgressEntryWithSeries } from '@/types';

/** Progress for the profile in the `profileId` cookie, for server-rendered pages. */
export async function getActiveProgress(): Promise<ProgressEntryWithSeries[]> {
  const profileId = Number((await cookies()).get('profileId')?.value);
  return profileId ? getProgressForProfile(profileId) : [];
}
