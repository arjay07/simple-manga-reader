import { getMangaDir } from '@/lib/settings';
import { getLibraryVolumes, getSeriesList } from '@/lib/db-queries';
import { getActiveProgress } from '@/lib/active-profile';
import { LibraryView } from '@/components/Library/LibraryView';
import { PageHeader } from '@/components/PageHeader';
import { GDriveOverlay } from '@/components/GDrive/GDriveOverlay';
import { BookIcon } from '@/components/ui/icons';

export const dynamic = 'force-dynamic';

export default async function LibraryPage() {
  const series = getSeriesList();

  return (
    <div className="min-h-dvh bg-background">
      {series.length === 0 ? (
        <>
          <PageHeader>
            <h1 className="text-xl font-semibold tracking-tight">Library</h1>
          </PageHeader>
          <main className="mx-auto flex max-w-7xl flex-col items-center px-4 py-24 text-center">
            <BookIcon size={44} strokeWidth={1.5} className="mb-4 text-muted" />
            <h2 className="text-lg font-semibold">Your library is empty</h2>
            <p className="mt-2 max-w-sm text-sm text-muted">
              Add a folder for each series, with its PDF or CBZ volumes inside, to:
            </p>
            <code className="mt-3 max-w-full break-all rounded-lg bg-surface-elevated px-3 py-1.5 text-sm">
              {getMangaDir()}
            </code>
            <p className="mt-3 text-sm text-muted">
              Then open the menu at the top right and choose Rescan library.
            </p>
          </main>
        </>
      ) : (
        <LibraryView
          series={series}
          volumes={getLibraryVolumes()}
          initialProgress={await getActiveProgress()}
        />
      )}
      <GDriveOverlay />
    </div>
  );
}
