'use client';

import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { apiUrl } from '@/lib/basePath';
import { STORAGE_KEYS } from '@/lib/constants';
import {
  getInstallMode,
  showInstallPrompt,
  subscribeInstallMode,
  type InstallMode,
} from '@/lib/install-prompt';
import { Dialog } from './ui/Dialog';
import { buttonStyles } from './ui/button-styles';
import { MoreIcon, ShareIcon } from './ui/icons';

interface InstallContextType {
  canInstall: boolean;
  /** Opens the browser's own prompt, or the manual steps where there is none. */
  install: () => void;
}

const InstallContext = createContext<InstallContextType | undefined>(undefined);

const isTouch = () => window.matchMedia('(pointer: coarse)').matches;
const noSubscription = () => () => {};

export function InstallProvider({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore<InstallMode>(
    subscribeInstallMode,
    getInstallMode,
    () => 'none',
  );
  const touch = useSyncExternalStore(noSubscription, isTouch, () => false);
  const pathname = usePathname();
  const [dismissed, setDismissed, loaded] = useLocalStorage<string>(
    STORAGE_KEYS.installDismissed,
    '',
  );
  const [showSteps, setShowSteps] = useState(false);

  function install() {
    setDismissed('true');
    if (mode === 'prompt') void showInstallPrompt();
    else setShowSteps(true);
  }

  // Without a captured prompt, Android may already have the app installed, so
  // it gets the menu item but no banner.
  const showBanner =
    loaded &&
    !dismissed &&
    touch &&
    pathname === '/library' &&
    (mode === 'prompt' || mode === 'ios');

  return (
    <InstallContext.Provider value={{ canInstall: mode !== 'none', install }}>
      {children}

      {showBanner && (
        <section
          aria-label="Install app"
          data-animate
          style={{ animation: 'slideUp 0.2s ease-out' }}
          className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md rounded-3xl border border-border bg-surface p-4 text-foreground shadow-2xl"
        >
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={apiUrl('/icon-192.png')} alt="" className="h-12 w-12 rounded-xl" />
            <div className="min-w-0">
              <p className="text-sm font-semibold">Install Manga Reader</p>
              <p className="text-sm text-muted">Open it from your home screen, full screen.</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button onClick={() => setDismissed('true')} className={`${buttonStyles.ghost} flex-1`}>
              Not now
            </button>
            <button onClick={install} className={`${buttonStyles.primary} flex-1`}>
              {mode === 'prompt' ? 'Install' : 'Show me how'}
            </button>
          </div>
        </section>
      )}

      <Dialog open={showSteps} onClose={() => setShowSteps(false)} title="Add to your home screen">
        <ol className="list-decimal space-y-3 pl-5 text-sm marker:text-muted">
          {mode === 'ios' ? (
            <>
              <li>
                Tap <ShareIcon size={18} className="inline align-text-bottom" /> Share. If you
                don&apos;t see it, tap <MoreIcon size={18} className="inline align-text-bottom" />{' '}
                first.
              </li>
              <li>Scroll down and tap Add to Home Screen.</li>
              <li>Tap Add.</li>
            </>
          ) : (
            <>
              <li>Open your browser&apos;s menu.</li>
              <li>Tap Install app or Add to Home screen.</li>
              <li>Confirm with Install or Add.</li>
            </>
          )}
        </ol>
      </Dialog>
    </InstallContext.Provider>
  );
}

export function useInstall(): InstallContextType {
  const context = useContext(InstallContext);
  if (!context) {
    throw new Error('useInstall must be used within an InstallProvider');
  }
  return context;
}
