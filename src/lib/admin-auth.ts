import { createHash, createHmac, randomBytes, timingSafeEqual } from 'crypto';
import type { NextRequest, NextResponse } from 'next/server';
import { apiError } from './api-response';
import { getSetting, setSetting } from './settings';

/**
 * Server-side admin check. Signing in with ADMIN_PASSWORD sets an httpOnly
 * cookie holding a signed expiry; every admin route calls {@link requireAdmin}.
 * With no ADMIN_PASSWORD set, admin routes are locked rather than open.
 */
export const ADMIN_COOKIE = 'admin-session';
export const ADMIN_SESSION_SECONDS = 90 * 24 * 60 * 60;

const SECRET_KEY = 'admin_session_secret';

function adminPassword(): string {
  return process.env.ADMIN_PASSWORD ?? '';
}

export function isAdminConfigured(): boolean {
  return adminPassword() !== '';
}

function safeEqual(a: string, b: string): boolean {
  // Hash first: timingSafeEqual needs equal lengths, and this hides the length.
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function verifyAdminPassword(candidate: string): boolean {
  return isAdminConfigured() && safeEqual(candidate, adminPassword());
}

function sign(expiresAt: string): string {
  let secret = getSetting(SECRET_KEY);
  if (!secret) {
    secret = randomBytes(32).toString('hex');
    setSetting(SECRET_KEY, secret);
  }
  // The password is part of the signature, so changing it ends every session.
  return createHmac('sha256', secret)
    .update(JSON.stringify([expiresAt, adminPassword()]))
    .digest('hex');
}

export function createAdminToken(now = Date.now()): string {
  const expiresAt = String(now + ADMIN_SESSION_SECONDS * 1000);
  return `${expiresAt}.${sign(expiresAt)}`;
}

export function isValidAdminToken(token: string | undefined, now = Date.now()): boolean {
  if (!token || !isAdminConfigured()) return false;
  const [expiresAt, signature, ...rest] = token.split('.');
  if (!expiresAt || !signature || rest.length > 0) return false;
  return safeEqual(signature, sign(expiresAt)) && Number(expiresAt) > now;
}

/** Returns the error response to send back, or null when the caller is an admin. */
export function requireAdmin(request: NextRequest): NextResponse | null {
  if (!isAdminConfigured()) {
    return apiError('Admin actions are locked until ADMIN_PASSWORD is set on the server', 403);
  }
  if (!isValidAdminToken(request.cookies.get(ADMIN_COOKIE)?.value)) {
    return apiError('Admin sign-in required', 401);
  }
  return null;
}
