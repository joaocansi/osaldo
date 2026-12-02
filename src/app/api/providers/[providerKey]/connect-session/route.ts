import { NextResponse } from 'next/server';
import { handleRouteError, readJsonBody } from '@/server/http';
import { connectSessionSchema } from '@/server/schemas';
import { getSyncService } from '@/server/services/sync.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: Promise<{ providerKey: string }> }
) {
  try {
    const { providerKey } = await context.params;
    const body = connectSessionSchema.parse(await readJsonBody(request));
    const service = await getSyncService();
    const session = await service.createConnectSession(providerKey, body);
    return NextResponse.json(session);
  } catch (error) {
    return handleRouteError(error);
  }
}
