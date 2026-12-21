const { shell } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const DRIVE_ABOUT_ENDPOINT = 'https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)';
const CREDENTIALS_SECRET_KEY = 'osaldo.drive.credentials';
const CLIENT_ID_REGEX = /^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/;

/** Parses key=value lines from `.env` / `.env.local` files without external deps. */
function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const out = {};
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[k] = v;
  }
  return out;
}

/**
 * Loads Google Desktop OAuth credentials from process.env, `.env.local`, `.env`,
 * or Flutter's drop-in `dart_defines.local.json` file at the workspace root.
 */
function loadDesktopOAuthConfig() {
  const repoRoot = path.resolve(__dirname, '../../..');
  const desktopRoot = path.resolve(__dirname, '..');
  const merged = {};

  for (const jsonPath of [
    path.join(repoRoot, 'dart_defines.local.json'),
    path.join(repoRoot, 'dart_defines.desktop.local.json'),
  ]) {
    if (fs.existsSync(jsonPath)) {
      try {
        Object.assign(merged, JSON.parse(fs.readFileSync(jsonPath, 'utf8')));
      } catch {
        // Ignore malformed optional defines file.
      }
    }
  }

  for (const envPath of [
    path.join(repoRoot, '.env'),
    path.join(repoRoot, '.env.local'),
    path.join(desktopRoot, '.env'),
    path.join(desktopRoot, '.env.local'),
  ]) {
    Object.assign(merged, parseEnvFile(envPath));
  }

  const clientId = (process.env.GOOGLE_DESKTOP_CLIENT_ID || merged.GOOGLE_DESKTOP_CLIENT_ID || '').trim();
  const clientSecret = (process.env.GOOGLE_DESKTOP_CLIENT_SECRET || merged.GOOGLE_DESKTOP_CLIENT_SECRET || '').trim();
  return { clientId, clientSecret };
}

function base64Url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function htmlPage(title, bodyHtml) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>body{font-family:Inter,system-ui,sans-serif;background:#0F1117;color:#F8FAFC;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
.card{max-width:440px;padding:28px;border-radius:14px;background:#161A22;border:1px solid #232A36;text-align:center}
h1{font-size:18px;margin:0 0 10px}p{font-size:14px;color:#94A3B8;line-height:1.5;margin:0}</style></head>
<body><div class="card">${bodyHtml}</div></body></html>`;
}

async function fetchDriveEmail(accessToken) {
  try {
    const res = await fetch(DRIVE_ABOUT_ENDPOINT, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.user?.emailAddress ?? null;
  } catch {
    return null;
  }
}

/**
 * Full Desktop Loopback OAuth 2.0 + PKCE (`S256`) service for Linux, Windows, and macOS.
 * Mirrors Flutter's `GoogleDriveAuthService._connectWindows` protocol with auto-refresh.
 */
class ElectronDriveOAuthService {
  constructor(secretStore) {
    this.secretStore = secretStore;
  }

  isConfigured() {
    const { clientId } = loadDesktopOAuthConfig();
    return CLIENT_ID_REGEX.test(clientId);
  }

  async connect() {
    const { clientId, clientSecret } = loadDesktopOAuthConfig();
    if (!clientId) {
      throw new Error(
        'GOOGLE_DESKTOP_CLIENT_ID não configurado. Crie um arquivo .env.local (ou copie seu dart_defines.local.json) na raiz do projeto.',
      );
    }
    if (!CLIENT_ID_REGEX.test(clientId)) {
      throw new Error('GOOGLE_DESKTOP_CLIENT_ID está incompleto ou em formato inválido.');
    }

    const state = base64Url(crypto.randomBytes(32));
    const codeVerifier = base64Url(crypto.randomBytes(48));
    const codeChallenge = base64Url(crypto.createHash('sha256').update(codeVerifier).digest());

    const server = http.createServer();
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });

    const address = server.address();
    const redirectUri = `http://127.0.0.1:${address.port}/oauth2/callback`;

    const authUrl = new URL(AUTH_ENDPOINT);
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', DRIVE_APPDATA_SCOPE);
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('code_challenge', codeChallenge);
    authUrl.searchParams.set('code_challenge_method', 'S256');
    authUrl.searchParams.set('access_type', 'offline');
    authUrl.searchParams.set('prompt', 'consent');

    try {
      const codePromise = new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('A autorização expirou. Volte ao aplicativo e tente novamente.'));
        }, 3 * 60 * 1000);

        server.on('request', (req, res) => {
          const reqUrl = new URL(req.url || '/', redirectUri);
          if (reqUrl.pathname !== '/oauth2/callback') {
            res.writeHead(404);
            res.end();
            return;
          }
          clearTimeout(timeout);
          const errCode = reqUrl.searchParams.get('error');
          const returnedState = reqUrl.searchParams.get('state');
          const code = reqUrl.searchParams.get('code');

          if (errCode) {
            res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(htmlPage('Saldo — Falha', `<h1>Autorização negada</h1><p>${escapeHtml(errCode)}</p>`));
            reject(new Error(errCode));
            return;
          }
          if (!code || returnedState !== state) {
            res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(htmlPage('Saldo — Falha', '<h1>Callback OAuth inválido</h1><p>O parâmetro state não corresponde.</p>'));
            reject(new Error('state mismatch'));
            return;
          }

          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(
            htmlPage(
              'Saldo — Conectado',
              '<h1>Conta conectada!</h1><p>Você já pode fechar esta aba e voltar ao Saldo.</p>',
            ),
          );
          resolve(code);
        });
      });

      await shell.openExternal(authUrl.toString());
      const code = await codePromise;

      const body = new URLSearchParams({
        client_id: clientId,
        code,
        code_verifier: codeVerifier,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      });
      if (clientSecret) body.set('client_secret', clientSecret);

      const tokenRes = await fetch(TOKEN_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      const tokenJson = await tokenRes.json();
      if (!tokenRes.ok || !tokenJson.access_token) {
        throw new Error(tokenJson.error || tokenJson.error_description || 'invalid_grant');
      }

      const stored = {
        accessToken: tokenJson.access_token,
        refreshToken: tokenJson.refresh_token || null,
        expiresAt: Date.now() + Math.max(60, Number(tokenJson.expires_in) || 3500) * 1000,
      };
      this.secretStore.set(CREDENTIALS_SECRET_KEY, JSON.stringify(stored));
      const accountEmail = await fetchDriveEmail(stored.accessToken);
      return { accessToken: stored.accessToken, accountEmail };
    } finally {
      server.close();
    }
  }

  async restore() {
    const raw = this.secretStore.get(CREDENTIALS_SECRET_KEY);
    if (!raw) return null;
    try {
      const creds = JSON.parse(raw);
      if (!creds?.accessToken) return null;

      // Refresh proactively when within 2 minutes of expiration
      if (creds.expiresAt && Date.now() >= creds.expiresAt - 120_000) {
        if (!creds.refreshToken) {
          this.secretStore.delete(CREDENTIALS_SECRET_KEY);
          return null;
        }
        const { clientId, clientSecret } = loadDesktopOAuthConfig();
        if (!clientId) return null;

        const body = new URLSearchParams({
          client_id: clientId,
          refresh_token: creds.refreshToken,
          grant_type: 'refresh_token',
        });
        if (clientSecret) body.set('client_secret', clientSecret);

        const res = await fetch(TOKEN_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString(),
        });
        const refreshed = await res.json();
        if (!res.ok || !refreshed.access_token) {
          this.secretStore.delete(CREDENTIALS_SECRET_KEY);
          return null;
        }

        const next = {
          accessToken: refreshed.access_token,
          refreshToken: refreshed.refresh_token || creds.refreshToken,
          expiresAt: Date.now() + Math.max(60, Number(refreshed.expires_in) || 3500) * 1000,
        };
        this.secretStore.set(CREDENTIALS_SECRET_KEY, JSON.stringify(next));
        const accountEmail = await fetchDriveEmail(next.accessToken);
        return { accessToken: next.accessToken, accountEmail };
      }

      const accountEmail = await fetchDriveEmail(creds.accessToken);
      return { accessToken: creds.accessToken, accountEmail };
    } catch {
      this.secretStore.delete(CREDENTIALS_SECRET_KEY);
      return null;
    }
  }

  async invalidateCachedSession() {
    this.secretStore.delete(CREDENTIALS_SECRET_KEY);
  }

  async disconnect() {
    this.secretStore.delete(CREDENTIALS_SECRET_KEY);
  }
}

module.exports = { ElectronDriveOAuthService, loadDesktopOAuthConfig };
