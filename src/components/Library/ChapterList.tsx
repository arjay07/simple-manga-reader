'use client';

import Link from 'next/link';
import { CheckIcon, PlayIcon } from '@/components/ui/icons';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { isVolumeFinished, type ProgressMap } from '@/lib/reading-status';
import { unitName } from '@/lib/unit-label';
import type { SeriesKind, Volume } from '@/types';

/**
 * Compact list rendering of a chapter series' reading units. Volumes use the
 * cover-tile grid ({@link VolumeGrid}); chapters read better as rows, the way
 * scanlation readers list them.
 */
export function ChapterList({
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
  return (
    <ul className="-mx-2 grid gap-x-6 md:grid-cols-2">
      {volumes.map((volume, i) => {
        const progress = progressMap[volume.id];
        const total = volume.page_count;
        const finished = isVolumeFinished(volume, progressMap);
        const reading = progress != null && !finished;

        const status = finished
          ? 'Finished'
          : reading
            ? total != null
              ? `Page ${progress.current_page} of ${total}`
              : `Page ${progress.current_page}`
            : total != null
              ? `${total} pages`
              : null;

        return (
          <li key={volume.id}>
            <Link
              href={`/read/${seriesId}/${volume.id}`}
              className="flex min-h-16 items-center gap-4 rounded-2xl px-2 py-2 transition-colors hover:bg-foreground/5"
            >
              <span
                aria-hidden="true"
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-medium tabular-nums ${
                  reading ? 'bg-accent text-accent-foreground' : 'bg-foreground/[0.07] text-muted'
                }`}
              >
                {finished ? (
                  <CheckIcon size={16} className="text-accent" />
                ) : reading ? (
                  <PlayIcon size={16} />
                ) : (
                  (volume.volume_number ?? i + 1)
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={`block truncate text-sm font-medium ${finished ? 'text-muted' : ''}`}
                >
                  {unitName(kind, volume)}
                </span>
                {status && (
                  <span className="block text-[13px] tabular-nums text-muted">{status}</span>
                )}
                {reading && total != null && (
                  <ProgressBar value={progress.current_page / total} className="mt-1.5" />
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
