'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useVolumeProgress } from '@/components/Library/VolumeProgress';
import { VolumeGrid } from '@/components/Library/VolumeGrid';
import { ChapterList } from '@/components/Library/ChapterList';
import { CoverImage } from './CoverImage';
import { SeriesContinueButton } from './SeriesContinueButton';
import { SeriesDescription } from './SeriesDescription';
import { useAdmin } from '@/components/AdminProvider';
import { Dialog } from '@/components/ui/Dialog';
import { buttonStyles } from '@/components/ui/button-styles';
import { MoreIcon, SearchIcon, TrashIcon } from '@/components/ui/icons';
import { useClickOutside } from '@/hooks/useClickOutside';
import { apiUrl } from '@/lib/basePath';
import { summarizeSeries } from '@/lib/reading-status';
import { unitCount, unitNoun } from '@/lib/unit-label';
import type { ProgressEntry, Series, Volume } from '@/types';

const MENU_ITEM =
  'flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm transition-colors hover:bg-foreground/10 disabled:opacity-50';

interface MetadataCandidate {
  mangadexId: string;
  title: string;
  description: string;
  author: string;
}

export function SeriesClientContent({
  series: initialSeries,
  volumes,
  initialProgress,
}: {
  series: Series;
  volumes: Volume[];
  initialProgress: ProgressEntry[];
}) {
  const progressMap = useVolumeProgress(initialProgress);
  const summary = useMemo(() => summarizeSeries(volumes, progressMap), [volumes, progressMap]);
  const { isAdmin } = useAdmin();
  const router = useRouter();

  const [series, setSeries] = useState(initialSeries);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useClickOutside(
    menuRef,
    useCallback(() => setMenuOpen(false), []),
    menuOpen,
  );
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchTitle, setSearchTitle] = useState(initialSeries.title);
  const [searching, setSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [candidates, setCandidates] = useState<MetadataCandidate[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(null);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const selectedCandidate = candidates[selectedIndex] ?? null;

  async function handleDelete() {
    setDeleting(true);
    setDeleteError('');
    try {
      const res = await fetch(apiUrl(`/api/manga/${series.id}`), { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      router.push('/library');
    } catch {
      setDeleteError('The series could not be deleted. Check the server log for the reason.');
      setDeleting(false);
    }
  }

  async function runSearch(title: string) {
    const trimmed = title.trim();
    if (!trimmed) return;
    setSearching(true);
    setErrorMsg('');
    setCandidates([]);
    try {
      const res = await fetch(
        apiUrl(`/api/manga/${series.id}/metadata/search?title=${encodeURIComponent(trimmed)}`),
      );
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? 'Search failed');
      }
      const data = (await res.json()) as { candidates: MetadataCandidate[] };
      setCandidates(data.candidates);
      setSelectedIndex(0);
      if (data.candidates.length === 0) {
        setErrorMsg('No matches found on MangaDex for this title. Try editing it above.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reach MangaDex.');
    } finally {
      setSearching(false);
    }
  }

  function handleOpenModal() {
    setModalOpen(true);
    setSearchTitle(series.title);
    runSearch(series.title);
  }

  async function handleConfirm() {
    if (!selectedCandidate) return;
    setSaving(true);
    const candidate = selectedCandidate;
    try {
      const res = await fetch(apiUrl(`/api/manga/${series.id}/metadata`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: candidate.description,
          author: candidate.author,
          mangadexId: candidate.mangadexId,
        }),
      });
      if (!res.ok) throw new Error('Save failed');
      const updated = (await res.json()) as Series;
      setSeries(updated);
      handleDismiss();
      // Fire after modal close so progress appears on the page, not blocking the dismiss.
      if (candidate.mangadexId) {
        void runBulkCoverFetch(candidate.mangadexId, series.id, volumes);
      }
    } catch {
      setErrorMsg('Failed to save metadata. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function runBulkCoverFetch(_mangadexId: string, seriesId: number, vols: Volume[]) {
    // Chapter series have no per-unit MangaDex "volume" cover, so only the
    // whole-series cover is fetched; each chapter falls back to its page-1
    // thumbnail. Volume series additionally fetch a cover per volume.
    const fetchPerUnit = series.kind === 'volume';
    const total = fetchPerUnit ? 1 + vols.length : 1;
    let failures = 0;
    setBulkProgress({ done: 0, total });
    setBulkError(null);

    try {
      const res = await fetch(apiUrl(`/api/manga/${seriesId}/cover/generate-web`), {
        method: 'POST',
      });
      if (!res.ok) {
        failures += 1;
        console.error(`Series cover fetch failed: ${res.status}`);
      }
    } catch (err) {
      failures += 1;
      console.error('Series cover fetch error:', err);
    }
    setBulkProgress({ done: 1, total });

    if (!fetchPerUnit) {
      setBulkProgress(null);
      if (failures === total) {
        setBulkError('Cover fetch failed. MangaDex may be unreachable.');
        setTimeout(() => setBulkError(null), 8000);
      } else {
        router.refresh();
      }
      return;
    }

    for (let i = 0; i < vols.length; i++) {
      const vol = vols[i];
      if (i > 0) {
        // 250ms inter-request delay keeps us under MangaDex's ~5 req/sec rate limit.
        await new Promise((r) => setTimeout(r, 250));
      }
      try {
        const res = await fetch(apiUrl(`/api/manga/${seriesId}/${vol.id}/cover/generate-web`), {
          method: 'POST',
        });
        if (!res.ok) {
          failures += 1;
          console.error(`Volume ${vol.id} cover fetch failed: ${res.status}`);
        }
      } catch (err) {
        failures += 1;
        console.error(`Volume ${vol.id} cover fetch error:`, err);
      }
      setBulkProgress({ done: 2 + i, total });
    }

    setBulkProgress(null);
    if (failures === total) {
      setBulkError('Cover fetch failed for all volumes. MangaDex may be unreachable.');
      setTimeout(() => setBulkError(null), 8000);
    } else {
      router.refresh();
    }
  }

  function handleDismiss() {
    setModalOpen(false);
    setCandidates([]);
    setErrorMsg('');
  }

  const noun = unitNoun(series.kind).toLowerCase();

  return (
    <>
      <section className="relative isolate pb-2 pt-2 sm:pt-8">
        {/* The cover, blown up and blurred, tints the top of the page. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -top-16 -z-10 h-[30rem] w-screen -translate-x-1/2 overflow-hidden opacity-30 [mask-image:linear-gradient(black_20%,transparent)] dark:opacity-90"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={apiUrl(`/api/manga/${series.id}/cover`)}
            alt=""
            className="h-full w-full scale-150 object-cover blur-3xl saturate-150 dark:brightness-50"
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
        </div>

        <div className="grid grid-cols-[8rem_1fr] items-end gap-x-5 sm:grid-cols-[13rem_1fr] sm:items-start sm:gap-x-8">
          <div className="sm:row-span-2">
            <CoverImage series={series} />
          </div>
          <div className="min-w-0 self-end sm:self-start">
            <h1 className="text-balance break-words text-3xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              {series.title}
            </h1>
            {series.author && <p className="mt-2 text-sm text-foreground/75">{series.author}</p>}
            <p className="mt-1 text-sm tabular-nums text-foreground/75">
              {summary.finishedCount > 0
                ? `${summary.finishedCount} of ${unitCount(series.kind, volumes.length)} read`
                : unitCount(series.kind, volumes.length)}
            </p>
          </div>

          <div className="col-span-2 mt-5 sm:col-span-1 sm:col-start-2">
            <div className="flex items-center gap-2">
              <SeriesContinueButton
                seriesId={series.id}
                kind={series.kind}
                volumes={volumes}
                progressMap={progressMap}
              />
              {isAdmin && (
                <div className="relative" ref={menuRef}>
                  <button
                    onClick={() => setMenuOpen((v) => !v)}
                    aria-label="Manage series"
                    aria-expanded={menuOpen}
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-foreground/10 transition hover:bg-foreground/15 active:scale-95"
                  >
                    <MoreIcon />
                  </button>
                  {menuOpen && (
                    <div className="glass-dense pop-in absolute right-0 top-full z-10 mt-2 w-56 origin-top-right overflow-hidden rounded-2xl py-1.5 sm:left-0 sm:right-auto sm:origin-top-left">
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          handleOpenModal();
                        }}
                        className={MENU_ITEM}
                      >
                        <SearchIcon size={18} className="text-muted" />
                        Fetch metadata
                      </button>
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          setDeleteError('');
                          setConfirmingDelete(true);
                        }}
                        className={`${MENU_ITEM} text-danger`}
                      >
                        <TrashIcon size={18} />
                        Delete series
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {series.description && <SeriesDescription text={series.description} />}

            {bulkProgress && (
              <p role="status" className="mt-3 text-sm tabular-nums text-muted">
                Fetching covers… {bulkProgress.done}/{bulkProgress.total}
              </p>
            )}
            {bulkError && (
              <p role="alert" className="mt-3 text-sm text-danger">
                {bulkError}
              </p>
            )}
          </div>
        </div>
      </section>

      <Dialog
        open={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
        title="Delete this series?"
        footer={
          <>
            <button
              onClick={() => setConfirmingDelete(false)}
              disabled={deleting}
              className={buttonStyles.ghost}
            >
              Keep series
            </button>
            <button onClick={handleDelete} disabled={deleting} className={buttonStyles.danger}>
              {deleting ? 'Deleting…' : 'Delete series'}
            </button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-muted">
          This removes {series.title}, its covers, and everyone&apos;s reading progress in it. The
          files stay in your manga folder, so the next rescan adds the series back without that
          progress.
        </p>
        {deleteError && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {deleteError}
          </p>
        )}
      </Dialog>

      <Dialog
        open={modalOpen}
        onClose={() => !saving && handleDismiss()}
        title="Find on MangaDex"
        width="sm:max-w-xl"
        footer={
          <>
            <button onClick={handleDismiss} disabled={saving} className={buttonStyles.ghost}>
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={saving || !selectedCandidate}
              className={buttonStyles.primary}
            >
              {saving ? 'Saving…' : 'Use this match'}
            </button>
          </>
        }
      >
        <p className="text-sm text-muted">
          Edit the title if it&apos;s wrong, then pick the matching entry.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(searchTitle);
          }}
          className="mt-3 flex gap-2"
        >
          <input
            type="text"
            aria-label="Series title"
            value={searchTitle}
            onChange={(e) => setSearchTitle(e.target.value)}
            disabled={searching || saving}
            className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-base disabled:opacity-50 sm:text-sm"
          />
          <button
            type="submit"
            disabled={searching || saving || !searchTitle.trim()}
            className={buttonStyles.secondary}
          >
            Search
          </button>
        </form>
        {errorMsg && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {errorMsg}
          </p>
        )}
        <div className="mt-3 space-y-2">
          {searching && <p className="py-4 text-sm text-muted">Searching MangaDex…</p>}
          {candidates.map((c, i) => (
            <button
              key={c.mangadexId}
              onClick={() => setSelectedIndex(i)}
              aria-pressed={i === selectedIndex}
              className={`w-full rounded-xl border p-3 text-left transition-colors ${
                i === selectedIndex
                  ? 'border-accent bg-accent/10'
                  : 'border-border hover:bg-surface-elevated'
              }`}
            >
              <span className="block text-sm font-medium">{c.title}</span>
              {c.author && <span className="mt-0.5 block text-xs text-muted">{c.author}</span>}
              {c.description && (
                <span className="mt-1 line-clamp-2 text-xs text-muted">{c.description}</span>
              )}
            </button>
          ))}
        </div>
      </Dialog>

      <section className="mt-8">
        <h2 className="mb-4 text-xl font-semibold tracking-tight">{unitNoun(series.kind)}s</h2>
        {volumes.length === 0 ? (
          <p className="text-sm text-muted">
            No {noun}s found. Add files to this series&apos; folder, then rescan the library.
          </p>
        ) : series.kind === 'chapter' ? (
          <ChapterList
            seriesId={series.id}
            kind={series.kind}
            volumes={volumes}
            progressMap={progressMap}
          />
        ) : (
          <VolumeGrid
            seriesId={series.id}
            kind={series.kind}
            mangadexId={series.mangadex_id}
            volumes={volumes}
            progressMap={progressMap}
          />
        )}
      </section>
    </>
  );
}
