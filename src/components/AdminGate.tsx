'use client';

import Link from 'next/link';
import { useAdmin } from './AdminProvider';

/** Shown in place of an admin page when this device is not signed in. */
export function AdminGate() {
  const { toggleAdmin } = useAdmin();
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-lg font-semibold">This page needs Admin Mode</h1>
      <div className="flex gap-2">
        <Link href="/library" className="rounded px-4 py-2 text-sm hover:bg-surface-elevated">
          Back to library
        </Link>
        <button
          onClick={toggleAdmin}
          className="rounded bg-accent px-4 py-2 text-sm text-white hover:bg-accent-hover"
        >
          Turn on Admin Mode
        </button>
      </div>
    </main>
  );
}
