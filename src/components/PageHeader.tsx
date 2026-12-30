import Link from 'next/link';
import type { ReactNode } from 'react';
import { HeaderMenu } from './HeaderMenu';
import { ChevronLeftIcon } from './ui/icons';

/** Sticky top bar shared by every page outside the reader. */
export function PageHeader({ title, showBack = true }: { title?: ReactNode; showBack?: boolean }) {
  return (
    <header className="sticky top-0 z-20 bg-background/75 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {showBack ? (
          <Link
            href="/library"
            className="-ml-2 flex h-11 items-center gap-1 rounded-lg pl-1 pr-3 text-sm font-medium text-muted transition-colors hover:text-foreground"
          >
            <ChevronLeftIcon />
            Library
          </Link>
        ) : (
          <h1 className="text-xl font-bold tracking-tight">{title}</h1>
        )}
        <HeaderMenu />
      </div>
    </header>
  );
}
