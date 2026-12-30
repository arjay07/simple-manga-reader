'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { apiUrl } from '@/lib/basePath';

/** Asks for the admin password. Opens as a modal when mounted. */
export function AdminSignInDialog({
  configured,
  onSignedIn,
  onClose,
}: {
  configured: boolean;
  onSignedIn: () => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(apiUrl('/api/admin/session'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        onSignedIn();
        return;
      }
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? 'Could not sign in');
    } catch {
      setError('Could not reach the server');
    }
    setSubmitting(false);
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="admin-sign-in-title"
      className="m-auto w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-surface p-5 text-foreground shadow-lg backdrop:bg-black/60"
    >
      <h2 id="admin-sign-in-title" className="text-base font-semibold">
        Admin Mode
      </h2>
      {configured ? (
        <form onSubmit={handleSubmit} className="mt-3">
          <label htmlFor="admin-password" className="text-sm text-muted">
            Admin password
          </label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-base text-foreground focus:border-accent focus:outline-none"
          />
          {error && (
            <p role="alert" className="mt-2 text-sm text-red-500">
              {error}
            </p>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded px-3 py-2 text-sm hover:bg-surface-elevated"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded bg-accent px-3 py-2 text-sm text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {submitting ? 'Checking...' : 'Turn on'}
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="mt-3 text-sm text-muted">
            No admin password is set. Add <code>ADMIN_PASSWORD</code> to the app&apos;s{' '}
            <code>.env</code> file and restart the app, then try again.
          </p>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded px-3 py-2 text-sm hover:bg-surface-elevated"
            >
              Close
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
