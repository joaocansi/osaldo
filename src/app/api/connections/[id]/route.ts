import { NextResponse } from 'next/server';
import { handleRouteError } from '@/server/http';
import { getSyncService } from '@/server/services/sync.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const keepRemote = searchParams.get('keepRemote') === 'true';
    const service = await getSyncService();
    await service.deleteConnection(id, !keepRemote);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleRouteError(error);
  }
}
