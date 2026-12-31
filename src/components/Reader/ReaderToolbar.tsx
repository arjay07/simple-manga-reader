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
  'glass-dense flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-95';

/** 64px tall; the drawer-handle tab in MangaReader is offset to match. */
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
      className={`pointer-events-none absolute left-0 right-0 top-0 z-30 flex h-16 items-center justify-between gap-2 px-3 text-foreground transition duration-300 ease-out *:pointer-events-auto ${
        visible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      <Link href={`/library/${seriesId}`} aria-label="Back to series" className={BUTTON}>
        <ChevronLeftIcon size={22} />
      </Link>
      <div className="glass-dense min-w-0 rounded-full px-5 py-1.5 text-center">
        <p className="truncate text-sm font-semibold leading-tight">{title}</p>
        {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
      </div>
      <button onClick={onSettingsOpen} aria-label="Reader settings" className={BUTTON}>
        <SlidersIcon />
      </button>
    </div>
  );
}
