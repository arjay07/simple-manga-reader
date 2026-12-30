'use client';

import Link from 'next/link';
import { apiUrl } from '@/lib/basePath';
import { getNextUp, type ProgressMap } from '@/lib/reading-status';
import { unitLabel } from '@/lib/unit-label';
import type { LibraryVolume, SeriesListItem } from '@/types';
import { ProgressBar } from '@/components/ui/ProgressBar';

const MAX_ENTRIES = 10;

/**
 * One card per series being read, most recent first. A series whose latest
 * volume is finished shows the next one; a series with nothing left drops out.
 */
export function ContinueReading({
  items,
  progress,
}: {
  items: { series: SeriesListItem; volumes: LibraryVolume[] }[];
  progress: ProgressMap;
}) {
  const entries = items
    .flatMap(({ series, volumes }) => {
      const next = getNextUp(volumes, progress);
      return next?.lastRead && next.state !== 'finished' ? [{ series, ...next }] : [];
    })
    .sort((a, b) => (b.lastRead ?? '').localeCompare(a.lastRead ?? ''))
    .slice(0, MAX_ENTRIES);

  if (entries.length === 0) return null;

  return (
    <section aria-labelledby="continue-reading" className="mb-7">
      <h2 id="continue-reading" className="mb-3 text-base font-semibold">
        Continue reading
      </h2>
      <ul className="scrollbar-none -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6">
        {entries.map(({ series, volume, page, state }) => (
          <li
            key={series.id}
            className="w-[78vw] max-w-80 shrink-0 snap-start only:w-full only:max-w-md"
          >
            <Link
              href={`/read/${series.id}/${volume.id}`}
              className="flex h-full gap-4 rounded-2xl bg-surface p-3 transition-colors hover:bg-surface-elevated"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={apiUrl(`/api/manga/${series.id}/${volume.id}/thumbnail`)}
                alt=""
                className="aspect-[2/3] w-20 shrink-0 rounded-lg bg-surface-elevated object-cover"
              />
              <div className="flex min-w-0 flex-1 flex-col py-1">
                <p className="line-clamp-2 font-semibold leading-snug">{series.title}</p>
                <p className="mt-0.5 text-sm text-muted">
                  {unitLabel(series.kind, volume.volume_number)}
                </p>
                <div className="mt-auto">
                  {state === 'next' ? (
                    <p className="text-sm font-medium text-accent">Up next</p>
                  ) : (
                    <>
                      <p className="text-sm tabular-nums text-muted">
                        Page {page}
                        {volume.page_count != null && ` of ${volume.page_count}`}
                      </p>
                      {volume.page_count != null && (
                        <ProgressBar value={page / volume.page_count} className="mt-1.5" />
                      )}
                    </>
                  )}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
