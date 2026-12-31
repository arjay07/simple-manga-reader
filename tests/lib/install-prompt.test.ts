import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getInstallMode,
  INSTALL_CAPTURE_SCRIPT,
  showInstallPrompt,
  subscribeInstallMode,
  type BeforeInstallPromptEvent,
} from '@/lib/install-prompt';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile Safari/537.36';

function browser({ ua = MAC, touch = 0, standalone = false, secure = true } = {}) {
  vi.stubGlobal('navigator', { userAgent: ua, maxTouchPoints: touch });
  vi.stubGlobal('matchMedia', () => ({ matches: standalone }));
  vi.stubGlobal('isSecureContext', secure);
}

function promptEvent() {
  return Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn().mockResolvedValue(undefined),
    userChoice: Promise.resolve({ outcome: 'dismissed' as const }),
  }) satisfies BeforeInstallPromptEvent;
}

beforeEach(() => browser());

afterEach(() => {
  vi.unstubAllGlobals();
  delete window.__installPrompt;
  delete window.__appInstalled;
});

describe('getInstallMode', () => {
  it('recognises iPhones, and iPads that report as Macs', () => {
    browser({ ua: IPHONE, touch: 5 });
    expect(getInstallMode()).toBe('ios');
    browser({ ua: MAC, touch: 5 });
    expect(getInstallMode()).toBe('ios');
    browser({ ua: MAC });
    expect(getInstallMode()).toBe('none');
  });

  it('offers Android steps only over a secure connection', () => {
    browser({ ua: ANDROID, touch: 5 });
    expect(getInstallMode()).toBe('android');
    browser({ ua: ANDROID, touch: 5, secure: false });
    expect(getInstallMode()).toBe('none');
  });

  it('offers nothing inside the installed app', () => {
    browser({ ua: IPHONE, touch: 5, standalone: true });
    expect(getInstallMode()).toBe('none');
  });
});

describe('captured install event', () => {
  it('is held, notifies, is used once, and ends when the app is installed', async () => {
    new Function(INSTALL_CAPTURE_SCRIPT)();
    const onChange = vi.fn();
    const unsubscribe = subscribeInstallMode(onChange);

    const event = promptEvent();
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(getInstallMode()).toBe('prompt');
    expect(onChange).toHaveBeenCalledTimes(1);

    await showInstallPrompt();
    expect(event.prompt).toHaveBeenCalledOnce();
    expect(getInstallMode()).toBe('none');

    browser({ ua: ANDROID, touch: 5 });
    window.dispatchEvent(new Event('appinstalled'));
    expect(getInstallMode()).toBe('none');
    unsubscribe();
  });
});
