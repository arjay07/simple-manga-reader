import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { downloadManager } from '@/lib/gdrive/download-manager';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const denied = requireAdmin(request);
  if (denied) return denied;

  const job = downloadManager.getActiveJob();

  if (!job) {
    return NextResponse.json({ active: false });
  }

  return NextResponse.json({
    active: true,
    job: downloadManager.getJobSnapshot(job),
  });
}
