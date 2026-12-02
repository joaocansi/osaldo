import { NextResponse } from 'next/server';
import { handleRouteError } from '@/server/http';
import { getSyncService } from '@/server/services/sync.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const service = await getSyncService();
    const connections = await service.listConnections();
    return NextResponse.json({ connections });
  } catch (error) {
    return handleRouteError(error);
  }
}
