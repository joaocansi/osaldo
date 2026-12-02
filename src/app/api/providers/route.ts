import { NextResponse } from 'next/server';
import { handleRouteError } from '@/server/http';
import { getProviderRegistry } from '@/server/providers/registry';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const registry = getProviderRegistry();
    return NextResponse.json({ providers: registry.listInfo() });
  } catch (error) {
    return handleRouteError(error);
  }
}
