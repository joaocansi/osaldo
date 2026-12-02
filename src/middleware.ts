import { NextResponse, type NextRequest } from 'next/server';
import {
  getAuthConfig,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from '@/lib/session-token';

const PUBLIC_API_PREFIXES = ['/api/health', '/api/auth/', '/api/webhooks/'];

export async function middleware(request: NextRequest) {
  const { authEnabled, signingSecret } = getAuthConfig();
  const { pathname } = request.nextUrl;

  // If APP_PASSWORD is not configured, keep local mode open (and redirect /login -> /)
  if (!authEnabled) {
    if (pathname === '/login') {
      return NextResponse.redirect(new URL('/', request.url));
    }
    return NextResponse.next();
  }

  // Allow public endpoints (health check, login/logout, and provider webhooks)
  if (PUBLIC_API_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const isAuthenticated = await verifySessionToken(token, signingSecret);

  if (pathname === '/login') {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    return NextResponse.next();
  }

  if (isAuthenticated) {
    return NextResponse.next();
  }

  if (pathname.startsWith('/api/')) {
    return NextResponse.json(
      {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Sessão expirada ou não autenticada. Faça login para continuar.',
        },
      },
      { status: 401 }
    );
  }

  const loginUrl = new URL('/login', request.url);
  if (pathname !== '/') {
    loginUrl.searchParams.set('next', pathname);
  }
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    /*
     * Protect all app routes and /api routes, skipping Next.js internals & static assets.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
