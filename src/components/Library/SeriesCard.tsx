'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAdmin } from '@/components/AdminProvider';
import { CoverMenu } from './CoverMenu';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { apiUrl } from '@/lib/basePath';
import { unitCount } from '@/lib/unit-label';
import type { SeriesStatus } from '@/lib/reading-status';
import type { SeriesListItem } from '@/types';

export function SeriesCard({
  series,
  status,
  finishedCount,
}: {
  series: SeriesListItem;
  status: SeriesStatus;
  finishedCount: number;
}) {
  const { id, title, volume_count: volumeCount, kind, mangadex_id: mangadexId } = series;
  const [imgError, setImgError] = useState(false);
  const [cacheBust, setCacheBust] = useState(0);
  const { isAdmin } = useAdmin();

  function handleCoverUpdated() {
    setImgError(false);
    setCacheBust((prev) => prev + 1);
  }

  return (
    <Link
      href={`/library/${id}`}
      className="group block rounded-2xl transition active:scale-[0.98]"
    >
      <div className="cover-edge relative aspect-[2/3] w-full overflow-hidden rounded-2xl bg-surface-elevated shadow-lg shadow-black/10">
        {!imgError ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            key={cacheBust}
            src={apiUrl(`/api/manga/${id}/cover?v=${cacheBust}`)}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center p-4">
            <span className="text-center text-lg font-semibold text-muted">{title}</span>
          </div>
        )}
        {isAdmin && (
          <CoverMenu
            target="series"
            seriesId={id}
            mangadexId={mangadexId}
            onUpdated={handleCoverUpdated}
          />
        )}
      </div>
      <h3 className="mt-3 line-clamp-2 text-sm font-medium leading-snug">{title}</h3>
      <p className="mt-1 text-[13px] tabular-nums text-muted">
        {status === 'finished'
          ? `Finished · ${unitCount(kind, volumeCount)}`
          : finishedCount > 0
            ? `${finishedCount} of ${unitCount(kind, volumeCount)} read`
            : status === 'reading'
              ? `Reading · ${unitCount(kind, volumeCount)}`
              : unitCount(kind, volumeCount)}
      </p>
      {status === 'reading' && finishedCount > 0 && (
        <ProgressBar value={finishedCount / volumeCount} className="mt-2" />
      )}
    </Link>
  );
}
