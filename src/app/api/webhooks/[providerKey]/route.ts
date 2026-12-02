import { after, NextResponse } from 'next/server';
import { DomainError } from '@/server/errors';
import { handleRouteError } from '@/server/http';
import { getProviderRegistry } from '@/server/providers/registry';
import { getSyncService } from '@/server/services/sync.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(
  request: Request,
  context: { params: Promise<{ providerKey: string }> }
) {
  try {
    const { providerKey } = await context.params;
    const rawBody = await request.text();
    const url = new URL(request.url);

    const registry = getProviderRegistry();
    const adapter = registry.get(providerKey);

    if (adapter.verifyWebhook) {
      const valid = adapter.verifyWebhook({
        rawBody,
        headers: request.headers,
        url,
      });
      if (!valid) {
        throw new DomainError(
          401,
          'INVALID_WEBHOOK_SIGNATURE',
          'Assinatura ou segredo do webhook inválido.'
        );
      }
    }

    let payload: unknown = {};
    if (rawBody.trim()) {
      try {
        payload = JSON.parse(rawBody);
      } catch {
        throw new DomainError(400, 'INVALID_JSON', 'Payload JSON inválido no webhook.');
      }
    }

    const parsed = adapter.parseWebhook
      ? adapter.parseWebhook(payload)
      : { event: 'unsupported', action: 'IGNORE' as const };

    if (parsed.action !== 'IGNORE' && parsed.externalConnectionId) {
      // Responde 200 OK imediatamente para o provedor e executa o sync em background via after()
      after(async () => {
        try {
          const service = await getSyncService();
          await service.handleWebhook(providerKey, payload);
        } catch (err) {
          console.error(`[Webhook Background Sync Error] provider=${providerKey}`, err);
        }
      });
    }

    return NextResponse.json({
      accepted: true,
      event: parsed.event,
      action: parsed.action,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
