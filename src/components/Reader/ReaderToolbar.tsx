'use client';

import Link from 'next/link';
import { ChevronLeftIcon, SlidersIcon } from '@/components/ui/icons';

interface ReaderToolbarProps {
  visible: boolean;
  seriesId: string;
  title: string;
  subtitle?: string;
  onSettingsOpen: () => void;
}

const BUTTON =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/10';

/** 56px tall; the drawer-handle tab in MangaReader is offset to match. */
export default function ReaderToolbar({
  visible,
  seriesId,
  title,
  subtitle,
  onSettingsOpen,
}: ReaderToolbarProps) {
  return (
    <div
      inert={!visible}
      className={`absolute left-0 right-0 top-0 z-30 flex h-14 items-center gap-2 bg-background/90 px-2 text-foreground backdrop-blur-sm transition-transform duration-300 ease-in-out ${
        visible ? 'translate-y-0' : '-translate-y-full'
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      <Link href={`/library/${seriesId}`} aria-label="Back to series" className={BUTTON}>
        <ChevronLeftIcon size={22} />
      </Link>
      <div className="min-w-0 flex-1 text-center">
        <p className="truncate text-sm font-semibold leading-tight">{title}</p>
        {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
      </div>
      <button onClick={onSettingsOpen} aria-label="Reader settings" className={BUTTON}>
        <SlidersIcon />
      </button>
    </div>
  );
}
