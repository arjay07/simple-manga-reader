import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { deleteSeries, getSeries, getVolumesBySeries } from '@/lib/db-queries';
import { apiError, apiSuccess } from '@/lib/api-response';
import fs from 'fs';
import path from 'path';
import { getMangaDir } from '@/lib/settings';
import { queueProcessor } from '@/lib/panel-detect/queue-processor';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ seriesId: string }> },
) {
  try {
    const { seriesId } = await params;

    const series = getSeries(seriesId);
    if (!series) {
      return apiError('Series not found', 404);
    }

    const volumes = getVolumesBySeries(seriesId);
    return apiSuccess({ ...series, volumes });
  } catch (error) {
    console.error('Failed to fetch series:', error);
    return apiError('Failed to fetch series');
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ seriesId: string }> },
) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const { seriesId } = await params;

    const series = getSeries(seriesId);
    if (!series) {
      return apiError('Series not found', 404);
    }

    // Stop detection first so it doesn't keep working on volumes that are going away.
    const queue = queueProcessor.getState();
    if (queue.seriesId === series.id && (queue.status === 'running' || queue.status === 'paused')) {
      queueProcessor.cancel();
    }

    deleteSeries(series.id);

    // Covers go only once the rows are gone, so a failed delete loses nothing.
    // Leftover cover files are harmless, so failing to remove them is not an error.
    try {
      fs.rmSync(path.join(getMangaDir(), series.folder_name, '.covers'), {
        recursive: true,
        force: true,
      });
    } catch (error) {
      console.error('Series deleted, but its covers could not be removed:', error);
    }

    return apiSuccess({ success: true });
  } catch (error) {
    console.error('Failed to delete series:', error);
    return apiError('Failed to delete series');
  }
}
