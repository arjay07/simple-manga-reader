import Link from 'next/link';
import type { ReactNode } from 'react';
import { HeaderMenu } from './HeaderMenu';
import { ChevronLeftIcon } from './ui/icons';

/**
 * Sticky top bar shared by every page outside the reader. It is clear at the top
 * of the page, so artwork runs up behind it, and frosts over once scrolled.
 * Pass `children` to replace the link back to the library.
 */
export function PageHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 isolate">
      {/* A sibling layer, because a blurred header would stop its own menu blurring. */}
      <div aria-hidden="true" className="header-scrim absolute inset-0 -z-10" />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {children ?? (
          <Link
            href="/library"
            aria-label="Back to library"
            className="glass flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95"
          >
            <ChevronLeftIcon className="-ml-0.5" />
          </Link>
        )}
        <HeaderMenu />
      </div>
    </header>
  );
}
