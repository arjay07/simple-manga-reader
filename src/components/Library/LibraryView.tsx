'use client';

import { useMemo, useState } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { STORAGE_KEYS } from '@/lib/constants';
import { summarizeSeries, type SeriesStatus } from '@/lib/reading-status';
import type { LibraryVolume, ProgressEntry, SeriesListItem } from '@/types';
import { CloseIcon, SearchIcon } from '@/components/ui/icons';
import { ContinueReading } from './ContinueReading';
import { SeriesCard } from './SeriesCard';
import { useVolumeProgress } from './VolumeProgress';

type Filter = 'all' | SeriesStatus;
type Sort = 'title' | 'recent' | 'added';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'reading', label: 'Reading' },
  { value: 'unread', label: 'Unread' },
  { value: 'finished', label: 'Finished' },
];

const SORTS: { value: Sort; label: string }[] = [
  { value: 'title', label: 'Title' },
  { value: 'recent', label: 'Last read' },
  { value: 'added', label: 'Newest volumes' },
];

const byTitle = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** Lower-cases and strips accents, so "pokemon" finds "Pokémon". */
function searchable(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

export function LibraryView({
  series,
  volumes,
  initialProgress,
}: {
  series: SeriesListItem[];
  volumes: LibraryVolume[];
  initialProgress: ProgressEntry[];
}) {
  const progress = useVolumeProgress(initialProgress);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useLocalStorage<Sort>(STORAGE_KEYS.librarySort, 'title');

  const items = useMemo(() => {
    const bySeries = new Map<number, LibraryVolume[]>();
    for (const v of volumes) {
      const own = bySeries.get(v.series_id);
      if (own) own.push(v);
      else bySeries.set(v.series_id, [v]);
    }
    return series.map((s) => {
      const own = bySeries.get(s.id) ?? [];
      const added = own.reduce((max, v) => (v.created_at > max ? v.created_at : max), '');
      return { series: s, volumes: own, added, ...summarizeSeries(own, progress) };
    });
  }, [series, volumes, progress]);

  const terms = searchable(query).split(/\s+/).filter(Boolean);
  const matching = items.filter(({ series: s }) => {
    const text = searchable(`${s.title} ${s.author ?? ''}`);
    return terms.every((term) => text.includes(term));
  });
  const shown = matching
    .filter((item) => filter === 'all' || item.status === filter)
    .sort((a, b) => {
      const titles = byTitle.compare(a.series.title, b.series.title);
      if (sort === 'recent') return (b.lastRead ?? '').localeCompare(a.lastRead ?? '') || titles;
      if (sort === 'added') return b.added.localeCompare(a.added) || titles;
      return titles;
    });

  const isBrowsing = terms.length === 0 && filter === 'all';

  return (
    <>
      <div className="relative mb-5 sm:max-w-md">
        <SearchIcon
          size={18}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search title or author"
          aria-label="Search your library"
          className="h-11 w-full rounded-xl bg-surface pl-10 pr-11 text-base text-foreground placeholder:text-muted-foreground sm:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted hover:text-foreground"
          >
            <CloseIcon size={18} />
          </button>
        )}
      </div>

      {isBrowsing && <ContinueReading items={items} progress={progress} />}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div
          role="group"
          aria-label="Filter by reading status"
          className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0"
        >
          {FILTERS.map(({ value, label }) => {
            const count =
              value === 'all'
                ? matching.length
                : matching.filter((item) => item.status === value).length;
            const active = filter === value;
            return (
              <button
                key={value}
                onClick={() => setFilter(value)}
                aria-pressed={active}
                className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-foreground text-background'
                    : 'bg-surface text-muted hover:bg-surface-elevated hover:text-foreground'
                }`}
              >
                {label}
                <span className={`tabular-nums ${active ? 'opacity-70' : 'text-muted-foreground'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-1 text-sm text-muted">
          Sort by
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            className="h-9 cursor-pointer rounded-lg bg-background px-1 [field-sizing:content] font-medium text-foreground"
          >
            {SORTS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {shown.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 min-[480px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {shown.map(({ series: s, status, finishedCount }) => (
            <SeriesCard key={s.id} series={s} status={status} finishedCount={finishedCount} />
          ))}
        </div>
      ) : (
        <div className="py-16 text-center">
          <p className="font-medium">
            {terms.length > 0 ? `Nothing matches “${query.trim()}”` : 'Nothing here yet'}
          </p>
          <button
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
            className="mt-2 min-h-11 px-3 text-sm font-medium text-accent hover:text-accent-hover"
          >
            Show the whole library
          </button>
        </div>
      )}
    </>
  );
}
