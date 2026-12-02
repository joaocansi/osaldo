import { NextResponse } from 'next/server';
import { handleRouteError, readJsonBody } from '@/server/http';
import { registerConnectionSchema } from '@/server/schemas';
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
    const body = registerConnectionSchema.parse(await readJsonBody(request));
    const service = await getSyncService();
    const result = await service.registerAndSyncConnection(
      providerKey,
      body.externalConnectionId
    );
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
