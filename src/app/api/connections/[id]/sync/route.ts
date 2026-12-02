import { NextResponse } from 'next/server';
import { handleRouteError, readJsonBody } from '@/server/http';
import { getSyncService } from '@/server/services/sync.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await readJsonBody<{ triggerRefresh?: boolean }>(request);
    const service = await getSyncService();
    const result = await service.syncConnection(id, Boolean(body.triggerRefresh));
    return NextResponse.json(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
