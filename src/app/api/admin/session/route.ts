import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_SECONDS,
  createAdminToken,
  isAdminConfigured,
  isValidAdminToken,
  verifyAdminPassword,
} from '@/lib/admin-auth';
import { apiError, apiSuccess, parseJsonBody } from '@/lib/api-response';

const MAX_FAILURES = 10;
const FAILURE_WINDOW_MS = 5 * 60 * 1000;

// Shared by all callers: behind a proxy there is no client address to trust.
let failures: number[] = [];

function setSessionCookie(
  request: NextRequest,
  response: NextResponse,
  value: string,
  maxAge: number,
) {
  const protocol =
    request.headers.get('x-forwarded-proto') ?? request.nextUrl.protocol.replace(':', '');
  response.cookies.set(ADMIN_COOKIE, value, {
    httpOnly: true,
    sameSite: 'lax',
    // The app is also used over plain HTTP on the home network.
    secure: protocol === 'https',
    path: '/',
    maxAge,
  });
  return response;
}

export async function GET(request: NextRequest) {
  const response = apiSuccess({
    configured: isAdminConfigured(),
    isAdmin: isValidAdminToken(request.cookies.get(ADMIN_COOKIE)?.value),
  });
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

export async function POST(request: NextRequest) {
  if (!isAdminConfigured()) {
    return apiError('Set ADMIN_PASSWORD on the server to use Admin Mode', 403);
  }

  const now = Date.now();
  failures = failures.filter((at) => now - at < FAILURE_WINDOW_MS);
  if (failures.length >= MAX_FAILURES) {
    return apiError('Too many wrong passwords. Try again in a few minutes.', 429);
  }

  const body = await parseJsonBody<{ password?: unknown }>(request);
  if (typeof body?.password !== 'string' || !verifyAdminPassword(body.password)) {
    failures.push(now);
    return apiError('Wrong password', 401);
  }

  return setSessionCookie(
    request,
    apiSuccess({ isAdmin: true }),
    createAdminToken(now),
    ADMIN_SESSION_SECONDS,
  );
}

export async function DELETE(request: NextRequest) {
  return setSessionCookie(request, apiSuccess({ isAdmin: false }), '', 0);
}
