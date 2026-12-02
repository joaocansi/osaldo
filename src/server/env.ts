function parsePublicHttpsUrl(raw?: string): string | undefined {
  const value = (raw ?? '').trim();
  if (!value) return undefined;
  try {
    const parsed = new URL(value);
    const isLocalhost =
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname.endsWith('.local');
    if (parsed.protocol === 'https:' && !isLocalhost) {
      return value;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function getServerEnv() {
  const databaseUrl = (
    process.env.DATABASE_TURSO_DATABASE_URL ||
    process.env.TURSO_DATABASE_URL ||
    process.env.DATABASE_URL ||
    'file:./data/verda.sqlite'
  ).trim();

  const databaseAuthToken =
    (
      process.env.DATABASE_TURSO_AUTH_TOKEN ||
      process.env.TURSO_AUTH_TOKEN ||
      process.env.DATABASE_AUTH_TOKEN ||
      ''
    ).trim() || undefined;

  return {
    databaseUrl,
    databaseAuthToken,
    pluggy: {
      apiBaseUrl: (process.env.PLUGGY_API_BASE_URL ?? 'https://api.pluggy.ai').replace(/\/$/, ''),
      connectUrl: (process.env.PLUGGY_CONNECT_URL ?? 'https://connect.pluggy.ai').replace(/\/$/, ''),
      clientId: (process.env.PLUGGY_CLIENT_ID ?? '').trim(),
      clientSecret: (process.env.PLUGGY_CLIENT_SECRET ?? '').trim(),
      includeSandbox: (process.env.PLUGGY_INCLUDE_SANDBOX ?? 'true').toLowerCase() === 'true',
      webhookUrl: parsePublicHttpsUrl(process.env.PLUGGY_WEBHOOK_URL),
      webhookSecret: (process.env.PLUGGY_WEBHOOK_SECRET ?? '').trim() || undefined,
      oauthRedirectUri: parsePublicHttpsUrl(process.env.PLUGGY_OAUTH_REDIRECT_URI),
    },
  } as const;
}
