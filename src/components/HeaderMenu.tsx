'use client';

import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTheme } from './ThemeProvider';
import { useAdmin } from './AdminProvider';
import { useProfile } from './ProfileProvider';
import { useInstall } from './InstallProvider';
import { useClickOutside } from '@/hooks/useClickOutside';
import { apiUrl } from '@/lib/basePath';
import { ProfileAvatar } from './ProfileAvatar';
import { SwitchTrack } from './ui/Switch';
import {
  FolderIcon,
  InstallIcon,
  ListIcon,
  MoonIcon,
  PanelsIcon,
  RefreshIcon,
  ShieldIcon,
  SunIcon,
  UsersIcon,
} from './ui/icons';

const ITEM =
  'flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm text-foreground transition-colors hover:bg-surface-elevated disabled:opacity-50';

export function HeaderMenu() {
  const [open, setOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [showDirInput, setShowDirInput] = useState(false);
  const [mangaDir, setMangaDir] = useState('');
  const [dirError, setDirError] = useState('');
  const [savingDir, setSavingDir] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { theme, toggleTheme } = useTheme();
  const { isAdmin, toggleAdmin } = useAdmin();
  const { profile } = useProfile();
  const { canInstall, install } = useInstall();
  const router = useRouter();

  useClickOutside(
    menuRef,
    useCallback(() => setOpen(false), []),
    open,
  );

  async function handleRescan() {
    setScanning(true);
    try {
      const res = await fetch(apiUrl('/api/manga/scan'), { method: 'POST' });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setScanning(false);
      setOpen(false);
    }
  }

  async function handleOpenDirSetting() {
    setShowDirInput(true);
    setDirError('');
    try {
      const res = await fetch(apiUrl('/api/settings'));
      if (res.ok) {
        const data = await res.json();
        setMangaDir(data.manga_dir ?? '');
      }
    } catch {
      /* ignore */
    }
  }

  async function handleSaveDir() {
    setSavingDir(true);
    setDirError('');
    try {
      const res = await fetch(apiUrl('/api/settings'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ manga_dir: mangaDir }),
      });
      if (!res.ok) {
        const data = await res.json();
        setDirError(data.error ?? 'Failed to save');
        return;
      }
      setShowDirInput(false);
      setOpen(false);
      router.refresh();
    } finally {
      setSavingDir(false);
    }
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-11 w-11 items-center justify-center rounded-full"
        aria-label={profile ? `Menu for ${profile.name}` : 'Menu'}
        aria-expanded={open}
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-elevated text-base transition-colors hover:bg-border">
          <ProfileAvatar profile={profile} />
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-64 overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-xl">
          {profile && (
            <p className="truncate px-4 pb-1 pt-2 text-sm font-semibold">{profile.name}</p>
          )}
          <Link href="/" className={ITEM}>
            <UsersIcon size={18} className="text-muted" />
            {profile ? 'Switch profile' : 'Choose a profile'}
          </Link>
          <button onClick={toggleTheme} className={ITEM}>
            {theme === 'dark' ? (
              <SunIcon size={18} className="text-muted" />
            ) : (
              <MoonIcon size={18} className="text-muted" />
            )}
            {theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
          </button>
          <button onClick={handleRescan} disabled={scanning} className={ITEM}>
            <RefreshIcon size={18} className={`text-muted ${scanning ? 'animate-spin' : ''}`} />
            {scanning ? 'Scanning…' : 'Rescan library'}
          </button>
          {canInstall && (
            <button
              onClick={() => {
                setOpen(false);
                install();
              }}
              className={ITEM}
            >
              <InstallIcon size={18} className="text-muted" />
              Install app
            </button>
          )}

          <div className="my-1 border-t border-border" />
          <button role="switch" aria-checked={isAdmin} onClick={toggleAdmin} className={ITEM}>
            <ShieldIcon size={18} className="text-muted" />
            <span className="flex-1">Admin mode</span>
            <SwitchTrack checked={isAdmin} />
          </button>

          {isAdmin && (
            <>
              <button onClick={handleOpenDirSetting} aria-expanded={showDirInput} className={ITEM}>
                <FolderIcon size={18} className="text-muted" />
                Manga folder
              </button>
              {showDirInput && (
                <div className="px-4 pb-3 pt-1">
                  <input
                    type="text"
                    aria-label="Manga folder path"
                    value={mangaDir}
                    onChange={(e) => setMangaDir(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveDir();
                    }}
                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground"
                    placeholder="/path/to/manga"
                  />
                  {dirError && <p className="mt-1 text-xs text-danger">{dirError}</p>}
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={handleSaveDir}
                      disabled={savingDir}
                      className="h-9 flex-1 rounded-lg bg-accent text-sm font-medium text-accent-foreground hover:bg-accent-hover disabled:opacity-50"
                    >
                      {savingDir ? 'Saving…' : 'Save'}
                    </button>
                    <button
                      onClick={() => setShowDirInput(false)}
                      className="h-9 flex-1 rounded-lg bg-surface-elevated text-sm text-foreground hover:bg-border"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              <Link href="/admin/panel-detect" className={ITEM}>
                <PanelsIcon size={18} className="text-muted" />
                Panel detection
              </Link>
              <Link href="/admin/panel-jobs" className={ITEM}>
                <ListIcon size={18} className="text-muted" />
                Panel jobs
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
