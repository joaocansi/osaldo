import { NextResponse } from 'next/server';
import { handleRouteError } from '@/server/http';
import { getFinanceService } from '@/server/services/finance.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const service = await getFinanceService();
    const result = await service.seedLocalDemoData();
    return NextResponse.json(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
