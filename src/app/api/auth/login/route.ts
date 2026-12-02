import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  createSessionToken,
  getAuthConfig,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  verifyPassword,
} from '@/lib/session-token';
import { handleRouteError, readJsonBody } from '@/server/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const loginSchema = z.object({
  password: z.string().min(1, 'Informe sua senha de acesso.'),
});

export async function POST(request: Request) {
  try {
    const { authEnabled, password: expectedPassword, signingSecret } = getAuthConfig();

    if (!authEnabled) {
      return NextResponse.json({ ok: true, authEnabled: false });
    }

    const body = loginSchema.parse(await readJsonBody(request));
    const isValid = await verifyPassword(body.password, expectedPassword);

    if (!isValid) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Senha incorreta. Verifique a variável APP_PASSWORD configurada.',
          },
        },
        { status: 401 }
      );
    }

    const token = await createSessionToken(signingSecret, SESSION_TTL_SECONDS);
    const response = NextResponse.json({ ok: true, authEnabled: true });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: SESSION_TTL_SECONDS,
    });

    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
