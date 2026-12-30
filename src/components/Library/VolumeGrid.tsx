'use client';

import Link from 'next/link';
import { VolumeThumbnail } from './VolumeThumbnail';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { CheckIcon } from '@/components/ui/icons';
import { isVolumeFinished, type ProgressMap } from '@/lib/reading-status';
import { unitName } from '@/lib/unit-label';
import type { SeriesKind, Volume } from '@/types';

export function VolumeGrid({
  seriesId,
  kind,
  mangadexId,
  volumes,
  progressMap,
}: {
  seriesId: number;
  kind: SeriesKind;
  mangadexId: string | null;
  volumes: Volume[];
  progressMap: ProgressMap;
}) {
  // Two files can share a number (say, a PDF and a CBZ of volume 1). Only then
  // does the filename tell the reader something the number doesn't.
  const numbers = volumes.map((v) => v.volume_number);
  const isDuplicate = (n: number | null) => numbers.indexOf(n) !== numbers.lastIndexOf(n);

  return (
    <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-4 md:grid-cols-5 lg:grid-cols-7">
      {volumes.map((volume) => {
        const progress = progressMap[volume.id];
        const finished = isVolumeFinished(volume, progressMap);

        return (
          <Link
            key={volume.id}
            href={`/read/${seriesId}/${volume.id}`}
            title={volume.title}
            className="group block rounded-xl transition active:scale-[0.97]"
          >
            <div className="relative">
              <VolumeThumbnail
                seriesId={seriesId}
                volumeId={volume.id}
                volumeNumber={volume.volume_number}
                mangadexId={mangadexId}
              />
              {finished && (
                <span className="absolute bottom-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-foreground shadow">
                  <CheckIcon size={14} />
                </span>
              )}
            </div>
            <h3 className="mt-2 truncate text-sm font-medium">{unitName(kind, volume)}</h3>
            {isDuplicate(volume.volume_number) && (
              <p className="truncate text-xs text-muted">{volume.title}</p>
            )}
            {finished ? (
              <p className="text-xs text-muted">Finished</p>
            ) : progress ? (
              <>
                <p className="text-xs tabular-nums text-muted">
                  {volume.page_count != null
                    ? `${progress.current_page} / ${volume.page_count}`
                    : `Page ${progress.current_page}`}
                </p>
                {volume.page_count != null && (
                  <ProgressBar
                    value={progress.current_page / volume.page_count}
                    className="mt-1.5"
                  />
                )}
              </>
            ) : (
              volume.page_count != null && (
                <p className="text-xs tabular-nums text-muted">{volume.page_count} pages</p>
              )
            )}
          </Link>
        );
      })}
    </div>
  );
}
