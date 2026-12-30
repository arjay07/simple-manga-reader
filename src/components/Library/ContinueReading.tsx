'use client';

import Link from 'next/link';
import { apiUrl } from '@/lib/basePath';
import { getNextUp, type ProgressMap } from '@/lib/reading-status';
import { unitLabel } from '@/lib/unit-label';
import type { LibraryVolume, SeriesListItem } from '@/types';
import { PlayIcon } from '@/components/ui/icons';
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
      <h2 id="continue-reading" className="sr-only">
        Continue reading
      </h2>
      <ul className="scrollbar-none -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6">
        {entries.map(({ series, volume, page, state }) => (
          <li
            key={series.id}
            className="w-[86vw] max-w-[26rem] shrink-0 snap-start only:w-full sm:only:max-w-xl"
          >
            {/* Always dark: the text sits on blurred artwork, whatever the theme. */}
            <Link
              href={`/read/${series.id}/${volume.id}`}
              className="dark group relative isolate flex h-48 items-end gap-4 overflow-hidden rounded-3xl bg-surface p-4 text-foreground transition active:scale-[0.985] sm:h-56 sm:p-5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={apiUrl(`/api/manga/${series.id}/${volume.id}/thumbnail`)}
                alt=""
                className="absolute inset-0 -z-20 h-full w-full scale-150 object-cover blur-2xl saturate-150"
              />
              <span
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/60 to-black/35"
              />
              <span className="cover-edge relative aspect-[2/3] h-full shrink-0 overflow-hidden rounded-xl shadow-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={apiUrl(`/api/manga/${series.id}/${volume.id}/thumbnail`)}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="min-w-0 flex-1 pb-0.5">
                <span className="line-clamp-2 text-xl font-semibold leading-tight tracking-tight">
                  {series.title}
                </span>
                <span className="mt-1.5 block text-sm tabular-nums text-white/80">
                  {unitLabel(series.kind, volume.volume_number)}
                  {state === 'next'
                    ? ' is up next'
                    : `, page ${page}${volume.page_count != null ? ` of ${volume.page_count}` : ''}`}
                </span>
                {state !== 'next' && volume.page_count != null && (
                  <ProgressBar value={page / volume.page_count} className="mt-3" />
                )}
              </span>
              <span
                aria-hidden="true"
                className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-black shadow-lg transition group-hover:scale-105"
              >
                <PlayIcon size={16} className="ml-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
