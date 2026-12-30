'use client';

import { useState, type FormEvent } from 'react';
import { Dialog } from './ui/Dialog';
import { buttonStyles } from './ui/button-styles';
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
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
    <Dialog open onClose={onClose} title="Admin mode" width="sm:max-w-sm">
      {configured ? (
        <form onSubmit={handleSubmit}>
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
            className="mt-2 h-12 w-full rounded-2xl bg-foreground/[0.06] px-4 text-base text-foreground"
          />
          {error && (
            <p role="alert" className="mt-2 text-sm text-danger">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className={`${buttonStyles.primary} mt-4 w-full`}
          >
            {submitting ? 'Checking…' : 'Turn on'}
          </button>
        </form>
      ) : (
        <p className="text-sm leading-relaxed text-muted">
          No admin password is set. Add <code>ADMIN_PASSWORD</code> to the app&apos;s{' '}
          <code>.env</code> file and restart the app, then try again.
        </p>
      )}
    </Dialog>
  );
}
