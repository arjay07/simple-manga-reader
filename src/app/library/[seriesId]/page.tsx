import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { getActiveProgress } from '@/lib/active-profile';
import { getSeries, getVolumesBySeries } from '@/lib/db-queries';
import { SeriesClientContent } from './SeriesClientContent';

export default async function SeriesDetailPage({
  params,
}: {
  params: Promise<{ seriesId: string }>;
}) {
  const { seriesId } = await params;
  const series = getSeries(Number(seriesId));
  if (!series) notFound();

  return (
    <div className="min-h-dvh bg-background">
      <PageHeader />
      <main className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <SeriesClientContent
          series={series}
          volumes={getVolumesBySeries(series.id)}
          initialProgress={await getActiveProgress()}
        />
      </main>
    </div>
  );
}
