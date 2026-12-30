import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { getDb } from '@/lib/db';
import { searchManga } from '@/lib/mangadex';

export async function GET(req: NextRequest, { params }: { params: Promise<{ seriesId: string }> }) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const { seriesId } = await params;
  const db = getDb();

  const series = db.prepare('SELECT title FROM series WHERE id = ?').get(seriesId) as
    | { title: string }
    | undefined;

  if (!series) {
    return NextResponse.json({ error: 'Series not found' }, { status: 404 });
  }

  const overrideTitle = req.nextUrl.searchParams.get('title')?.trim();
  const query = overrideTitle && overrideTitle.length > 0 ? overrideTitle : series.title;

  try {
    const candidates = await searchManga(query);
    return NextResponse.json({ candidates });
  } catch (error) {
    console.error('MangaDex search failed:', error);
    return NextResponse.json({ error: 'Failed to reach MangaDex API' }, { status: 502 });
  }
}
