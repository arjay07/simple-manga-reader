'use client';

import Link from 'next/link';
import { useProfile } from '@/components/ProfileProvider';
import { buttonStyles } from '@/components/ui/button-styles';
import { PlayIcon } from '@/components/ui/icons';
import { getNextUp, type ProgressMap } from '@/lib/reading-status';
import { unitLabel, unitNoun } from '@/lib/unit-label';
import type { SeriesKind, Volume } from '@/types';

export function SeriesContinueButton({
  seriesId,
  kind,
  volumes,
  progressMap,
}: {
  seriesId: number;
  kind: SeriesKind;
  volumes: Volume[];
  progressMap: ProgressMap;
}) {
  const { profile, loading } = useProfile();
  const next = getNextUp(volumes, progressMap);
  if (!next) return null;

  const { volume, page, state } = next;
  const unit = unitLabel(kind, volume.volume_number);
  const label = {
    start: 'Start reading',
    next: `Start ${unit}`,
    resume: `Continue ${unit}`,
    finished: `Open last ${unitNoun(kind).toLowerCase()}`,
  }[state];

  // Without a profile nothing would be saved, so choose one first.
  const href = !profile && !loading ? '/' : `/read/${seriesId}/${volume.id}`;

  return (
    <Link href={href} className={`${buttonStyles.primary} h-12 w-full sm:w-auto sm:min-w-52`}>
      <PlayIcon size={16} />
      {label}
      {state === 'resume' && <span className="font-normal">page {page}</span>}
    </Link>
  );
}
