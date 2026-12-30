// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { NextRequest } from 'next/server';

const settings = vi.hoisted(() => new Map<string, string>());
vi.mock('@/lib/settings', () => ({
  getSetting: (key: string) => settings.get(key),
  setSetting: (key: string, value: string) => settings.set(key, value),
  getMangaDir: () => '/nonexistent',
}));
// A guarded route must refuse before it touches the database.
vi.mock('@/lib/db', () => ({
  getDb: () => {
    throw new Error('reached the database');
  },
}));

import {
  ADMIN_COOKIE,
  ADMIN_SESSION_SECONDS,
  createAdminToken,
  isValidAdminToken,
  requireAdmin,
} from '@/lib/admin-auth';

const API_DIR = path.resolve(__dirname, '../../src/app/api');

/** Handlers anyone may call. Everything else must refuse a signed-out caller. */
const PUBLIC = new Set([
  'GET admin/session',
  'POST admin/session',
  'DELETE admin/session',
  'GET manga',
  'POST manga/scan',
  'GET manga/[seriesId]',
  'GET manga/[seriesId]/cover',
  'GET manga/[seriesId]/[volumeId]/pdf',
  'GET manga/[seriesId]/[volumeId]/thumbnail',
  'GET panel-data/[volumeId]',
  'GET panel-data/[volumeId]/[page]',
  'GET panel-data/[volumeId]/pages',
  'GET panel-detect/page-image',
  'GET panel-queue/current',
  'GET panel-queue/series-status',
  'GET profiles',
  'POST profiles',
  'GET profiles/[id]',
  'PUT profiles/[id]',
  'DELETE profiles/[id]',
  'GET progress',
  'POST progress',
]);

const handlers = (fs.readdirSync(API_DIR, { recursive: true }) as string[])
  .filter((file) => path.basename(file) === 'route.ts')
  .flatMap((file) => {
    const source = fs.readFileSync(path.join(API_DIR, file), 'utf8');
    const route = path.dirname(file).split(path.sep).join('/');
    return [
      ...source.matchAll(/export (?:async function|const) (GET|POST|PUT|PATCH|DELETE)\b/g),
    ].map(([, method]) => ({ name: `${method} ${route}`, method, file: path.join(API_DIR, file) }));
  });
const guarded = handlers.filter((h) => !PUBLIC.has(h.name));

const request = (method: string, token?: string) =>
  new NextRequest('http://localhost/api/x', {
    method,
    headers: token ? { cookie: `${ADMIN_COOKIE}=${token}` } : {},
  });

beforeEach(() => vi.stubEnv('ADMIN_PASSWORD', 'correct horse'));
afterEach(() => vi.unstubAllEnvs());

describe('admin routes', () => {
  it('lists only handlers that exist as public', () => {
    const names = new Set(handlers.map((h) => h.name));
    expect([...PUBLIC].filter((name) => !names.has(name))).toEqual([]);
    expect(guarded.length).toBeGreaterThan(0);
  });

  it.each(guarded)('$name refuses a signed-out caller', async ({ method, file }) => {
    const route = await import(/* @vite-ignore */ file);
    const params = Promise.resolve({ seriesId: '1', volumeId: '1', jobId: '1' });
    expect((await route[method](request(method), { params })).status).toBe(401);
  });
});

describe('admin tokens', () => {
  it('accepts a fresh token and rejects forged, expired and malformed ones', () => {
    const token = createAdminToken();
    const [, signature] = token.split('.');
    expect(requireAdmin(request('POST', token))).toBeNull();
    expect(isValidAdminToken(`${Date.now() + 1e12}.${signature}`)).toBe(false);
    expect(isValidAdminToken(token, Date.now() + ADMIN_SESSION_SECONDS * 1000 + 1)).toBe(false);
    for (const bad of [undefined, '', 'true', `${token}.x`]) {
      expect(isValidAdminToken(bad)).toBe(false);
    }
  });

  it('ends sessions when the password changes, and locks when it is unset', () => {
    const token = createAdminToken();
    vi.stubEnv('ADMIN_PASSWORD', 'something else');
    expect(isValidAdminToken(token)).toBe(false);
    vi.stubEnv('ADMIN_PASSWORD', '');
    expect(requireAdmin(request('POST', createAdminToken()))?.status).toBe(403);
  });
});

describe('/api/admin/session', () => {
  const signIn = async (password: unknown, headers: Record<string, string> = {}) => {
    const { POST } = await import('@/app/api/admin/session/route');
    return POST(
      new NextRequest('http://localhost/api/admin/session', {
        method: 'POST',
        headers,
        body: JSON.stringify({ password }),
      }),
    );
  };
  beforeEach(() => vi.resetModules());

  it('sets a working httpOnly cookie for the right password', async () => {
    const res = await signIn('correct horse');
    expect(res.status).toBe(200);
    const cookie = res.cookies.get(ADMIN_COOKIE);
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'lax', secure: false });
    expect(isValidAdminToken(cookie?.value)).toBe(true);
    const https = await signIn('correct horse', { 'x-forwarded-proto': 'https' });
    expect(https.cookies.get(ADMIN_COOKIE)?.secure).toBe(true);
  });

  it('refuses wrong passwords, then stops accepting guesses', async () => {
    for (let i = 0; i < 10; i++) expect((await signIn(i ? 'nope' : undefined)).status).toBe(401);
    expect((await signIn('correct horse')).status).toBe(429);
  });

  it('refuses every password when none is configured', async () => {
    vi.stubEnv('ADMIN_PASSWORD', '');
    expect((await signIn('')).status).toBe(403);
  });
});
