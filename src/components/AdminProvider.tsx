'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { AdminSignInDialog } from './AdminSignInDialog';
import { apiUrl } from '@/lib/basePath';

interface AdminContextType {
  isAdmin: boolean;
  /** Opens the sign-in dialog when off; signs this device out when on. */
  toggleAdmin: () => void;
}

interface AdminSession {
  configured: boolean;
  isAdmin: boolean;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

async function fetchSession(): Promise<AdminSession | null> {
  try {
    const res = await fetch(apiUrl('/api/admin/session'));
    return res.ok ? ((await res.json()) as AdminSession) : null;
  } catch {
    return null;
  }
}

/**
 * Mirrors the server's admin session so the UI can hide admin controls. The
 * server checks every admin request itself; this state grants nothing.
 */
export function AdminProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchSession().then((session) => {
      if (cancelled || !session) return;
      setIsAdmin(session.isAdmin);
      setConfigured(session.configured);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function signOut() {
    try {
      const res = await fetch(apiUrl('/api/admin/session'), { method: 'DELETE' });
      if (!res.ok) return;
      setIsAdmin(false);
      router.refresh();
    } catch {
      // Still signed in, so leave the switch on.
    }
  }

  return (
    <AdminContext.Provider
      value={{ isAdmin, toggleAdmin: () => (isAdmin ? void signOut() : setSigningIn(true)) }}
    >
      {children}
      {signingIn && (
        <AdminSignInDialog
          configured={configured}
          onClose={() => setSigningIn(false)}
          onSignedIn={() => {
            setSigningIn(false);
            setIsAdmin(true);
            router.refresh();
          }}
        />
      )}
    </AdminContext.Provider>
  );
}

export function useAdmin(): AdminContextType {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
}
