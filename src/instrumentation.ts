export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { scanMangaDirectory } = await import('./lib/scanner');
    scanMangaDirectory();

    const { queueProcessor } = await import('./lib/panel-detect/queue-processor');
    queueProcessor.restoreFromDb();

    // Not awaited: the server should accept requests while this runs.
    const { backfillReadPageCounts } = await import('./lib/page-counts');
    const { backfillPageAspects } = await import('./lib/page-aspects');
    void backfillReadPageCounts()
      .catch((error) => console.error('Page count backfill failed:', error))
      .then(backfillPageAspects)
      .catch((error) => console.error('Page shape backfill failed:', error));
  }
}
