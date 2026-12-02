// Web Crypto API helpers — compatible with both Edge Middleware and Node.js Serverless Functions

export const SESSION_COOKIE_NAME = 'verda_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const textEncoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function hmacSha256(secret: string, message: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, textEncoder.encode(message));
  return new Uint8Array(sig);
}

export function getAuthConfig() {
  const password = (process.env.APP_PASSWORD ?? '').trim();
  const explicitSecret = (process.env.APP_SESSION_SECRET ?? '').trim();
  // Derives a stable signing secret from APP_PASSWORD when APP_SESSION_SECRET is omitted,
  // so self-hosters only need to configure APP_PASSWORD on Vercel.
  const signingSecret = explicitSecret || (password ? `verda-session-v1:${password}` : '');

  return {
    authEnabled: Boolean(password),
    password,
    signingSecret,
  };
}

export async function verifyPassword(inputPassword: string, expectedPassword: string): Promise<boolean> {
  if (!expectedPassword) return false;
  const fixedKey = 'verda-password-compare-v1';
  const [a, b] = await Promise.all([
    hmacSha256(fixedKey, inputPassword),
    hmacSha256(fixedKey, expectedPassword),
  ]);
  return timingSafeEqualBytes(a, b);
}

export async function createSessionToken(
  signingSecret: string,
  ttlSeconds = SESSION_TTL_SECONDS
): Promise<string> {
  const payload = {
    sub: 'owner',
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const payloadEncoded = toBase64Url(textEncoder.encode(JSON.stringify(payload)));
  const sig = await hmacSha256(signingSecret, payloadEncoded);
  return `${payloadEncoded}.${toBase64Url(sig)}`;
}

export async function verifySessionToken(
  token: string | undefined | null,
  signingSecret: string
): Promise<boolean> {
  if (!token || !signingSecret) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payloadEncoded, sigEncoded] = parts;
  if (!payloadEncoded || !sigEncoded) return false;

  try {
    const expectedSig = await hmacSha256(signingSecret, payloadEncoded);
    const providedSig = fromBase64Url(sigEncoded);
    if (!timingSafeEqualBytes(expectedSig, providedSig)) {
      return false;
    }

    const payloadJson = new TextDecoder().decode(fromBase64Url(payloadEncoded));
    const payload = JSON.parse(payloadJson) as { sub?: string; exp?: number };
    if (payload.sub !== 'owner' || typeof payload.exp !== 'number') {
      return false;
    }
    return payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export { SESSION_TTL_SECONDS };
