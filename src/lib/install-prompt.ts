/** Chrome's install event. Not in lib.dom, because only Chromium browsers fire it. */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  interface Window {
    __installPrompt?: BeforeInstallPromptEvent | null;
    __appInstalled?: boolean;
  }
}

/**
 * How this browser can install the app:
 * - `prompt`: the browser handed us its own install prompt.
 * - `ios` / `android`: only by hand, so show the steps.
 * - `none`: already running as an app, or installing isn't possible here.
 */
export type InstallMode = 'prompt' | 'ios' | 'android' | 'none';

const CHANGE_EVENT = 'installpromptchange';

/**
 * Runs inline in <head>: the browser can fire its install event before React
 * hydrates, and it fires only once per page load.
 */
export const INSTALL_CAPTURE_SCRIPT = `
  window.addEventListener('beforeinstallprompt', function(e) {
    e.preventDefault();
    window.__installPrompt = e;
    window.dispatchEvent(new Event('${CHANGE_EVENT}'));
  });
  window.addEventListener('appinstalled', function() {
    window.__installPrompt = null;
    window.__appInstalled = true;
    window.dispatchEvent(new Event('${CHANGE_EVENT}'));
  });
`;

export function subscribeInstallMode(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function getInstallMode(): InstallMode {
  if (window.__appInstalled || isStandalone()) return 'none';
  if (window.__installPrompt) return 'prompt';

  const ua = navigator.userAgent;
  // iPads report themselves as Macs, but no Mac has a touch screen.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  // Over plain HTTP, Android only makes a bookmark that opens in the browser.
  if (/Android/.test(ua) && window.isSecureContext) return 'android';
  return 'none';
}

/** Shows the browser's install prompt. Each captured event can be used once. */
export async function showInstallPrompt(): Promise<void> {
  const event = window.__installPrompt;
  if (!event) return;
  await event.prompt();
  await event.userChoice;
  window.__installPrompt = null;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
