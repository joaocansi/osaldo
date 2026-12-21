import { DRIVE_SYNC_FILE_NAME } from './oauth-utils';

export interface RemoteSnapshot {
  fileId: string;
  bytes: Uint8Array;
  version: string;
}

/** Remote storage contract for encrypted Drive snapshots. */
export interface DriveRemoteStore {
  download(): Promise<RemoteSnapshot | null>;
  upload(bytes: Uint8Array, previous?: RemoteSnapshot | null): Promise<void>;
}

/** Raised when optimistic concurrency detects a newer version on Drive. */
export class RemotePreconditionFailedError extends Error {
  constructor() {
    super('A versão remota do snapshot foi alterada por outro dispositivo.');
    this.name = 'RemotePreconditionFailedError';
  }
}

/** Raised when Google Drive API returns a structured HTTP error. */
export class DriveRemoteError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly reason?: string,
  ) {
    super(message);
    this.name = 'DriveRemoteError';
  }
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const MAX_SNAPSHOT_BYTES = 50 * 1024 * 1024;

/**
 * Wire-compatible Google Drive v3 `appDataFolder` remote store.
 * Mirrors Flutter's `GoogleDriveRemoteStore` (`osaldo-sync-v1.bin` + version checks).
 */
export class GoogleDriveRemoteStore implements DriveRemoteStore {
  constructor(
    private readonly accessToken: string,
    private readonly fetchImpl: FetchLike = globalThis.fetch.bind(globalThis),
  ) {}

  async download(): Promise<RemoteSnapshot | null> {
    const query = encodeURIComponent(`name = '${DRIVE_SYNC_FILE_NAME}' and trashed = false`);
    const listUrl =
      `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${query}&pageSize=2&fields=files(id,name,version)`;
    const listRes = await this.authedFetch(listUrl);
    const listJson = (await listRes.json()) as {
      files?: Array<{ id?: string; name?: string; version?: string }>;
    };
    const files = listJson.files ?? [];
    if (files.length > 1) {
      throw new DriveRemoteError('Há mais de um snapshot do Saldo no Drive.');
    }
    const file = files[0];
    if (!file?.id) return null;
    if (!file.version) {
      throw new DriveRemoteError('O Drive não retornou a versão do arquivo de sincronização.');
    }

    const mediaRes = await this.authedFetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`,
    );
    const buf = await mediaRes.arrayBuffer();
    return {
      fileId: file.id,
      bytes: new Uint8Array(buf),
      version: String(file.version),
    };
  }

  async upload(bytes: Uint8Array, previous?: RemoteSnapshot | null): Promise<void> {
    if (bytes.byteLength > MAX_SNAPSHOT_BYTES) {
      throw new Error('Snapshot acima do limite de 50 MB.');
    }
    if (!previous) {
      await this.createMultipart(bytes);
      return;
    }

    const metaRes = await this.authedFetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(previous.fileId)}?fields=id,version`,
    );
    const meta = (await metaRes.json()) as { id?: string; version?: string };
    if (!meta.version) {
      throw new DriveRemoteError('O Drive não retornou a versão do arquivo de sincronização.');
    }
    if (String(meta.version) !== previous.version) {
      throw new RemotePreconditionFailedError();
    }

    const patchRes = await this.fetchImpl(
      `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(previous.fileId)}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/octet-stream',
        },
        body: bytes as unknown as RequestInit['body'],
      },
    );
    if (patchRes.status === 412) {
      throw new RemotePreconditionFailedError();
    }
    await this.ensureOk(patchRes);
  }

  /** Fetches the authenticated Google account email from Drive `about.get`. */
  async fetchAccountEmail(): Promise<string | null> {
    try {
      const res = await this.authedFetch(
        'https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)',
      );
      const json = (await res.json()) as { user?: { emailAddress?: string } };
      return json.user?.emailAddress ?? null;
    } catch {
      return null;
    }
  }

  private async createMultipart(bytes: Uint8Array): Promise<void> {
    const boundary = `saldo-${Math.random().toString(36).slice(2)}${Date.now()}`;
    const metadata = JSON.stringify({
      name: DRIVE_SYNC_FILE_NAME,
      parents: ['appDataFolder'],
      mimeType: 'application/octet-stream',
    });
    const encoder = new TextEncoder();
    const prefix = encoder.encode(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
        `${metadata}\r\n--${boundary}\r\nContent-Type: application/octet-stream\r\n\r\n`,
    );
    const suffix = encoder.encode(`\r\n--${boundary}--\r\n`);
    const payload = new Uint8Array(prefix.length + bytes.length + suffix.length);
    payload.set(prefix, 0);
    payload.set(bytes, prefix.length);
    payload.set(suffix, prefix.length + bytes.length);

    const res = await this.fetchImpl(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: payload as unknown as RequestInit['body'],
      },
    );
    await this.ensureOk(res);
  }

  private async authedFetch(url: string, init?: RequestInit): Promise<Response> {
    let res: Response;
    try {
      res = await this.fetchImpl(url, {
        ...init,
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          ...(init?.headers ?? {}),
        },
      });
    } catch {
      throw new DriveRemoteError('Sem conexão com o Google Drive.');
    }
    await this.ensureOk(res);
    return res;
  }

  private async ensureOk(res: Response): Promise<void> {
    if (res.ok) return;
    const body = await res.text().catch(() => '');
    const reason = this.extractReason(body);
    const normalized = body.toLowerCase();

    if (res.status === 401) {
      throw new DriveRemoteError(
        'A sessão do Google Drive expirou. Reconecte sua conta Google.',
        401,
        reason,
      );
    }
    if (
      res.status === 403 &&
      (reason === 'accessNotConfigured' ||
        normalized.includes('has not been used') ||
        normalized.includes('is disabled'))
    ) {
      throw new DriveRemoteError(
        'Ative a Google Drive API no mesmo projeto do Client ID OAuth.',
        403,
        reason,
      );
    }
    if (res.status === 403) {
      throw new DriveRemoteError(
        'Acesso ao Drive negado. Autorize novamente o escopo drive.appdata.',
        403,
        reason,
      );
    }
    if (res.status === 404) {
      throw new DriveRemoteError(
        'O arquivo de sincronização não foi encontrado no Drive.',
        404,
        reason,
      );
    }
    if (res.status === 429) {
      throw new DriveRemoteError(
        'Limite temporário do Google Drive atingido. Tente mais tarde.',
        429,
        reason,
      );
    }
    if (res.status >= 500) {
      throw new DriveRemoteError(
        `O Google Drive está temporariamente indisponível (HTTP ${res.status}).`,
        res.status,
        reason,
      );
    }
    throw new DriveRemoteError(`Google Drive retornou HTTP ${res.status}.`, res.status, reason);
  }

  private extractReason(body: string): string | undefined {
    try {
      const parsed = JSON.parse(body) as {
        error?: { errors?: Array<{ reason?: string }> };
      };
      return parsed.error?.errors?.[0]?.reason;
    } catch {
      return undefined;
    }
  }
}
