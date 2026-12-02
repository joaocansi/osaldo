import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  getAuthConfig,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from '@/lib/session-token';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const { authEnabled, signingSecret } = getAuthConfig();
  if (!authEnabled) {
    return NextResponse.json({
      authEnabled: false,
      authenticated: true,
    });
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const authenticated = await verifySessionToken(token, signingSecret);

  return NextResponse.json({
    authEnabled: true,
    authenticated,
  });
}
