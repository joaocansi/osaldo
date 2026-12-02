import { NextResponse } from 'next/server';
import { handleRouteError } from '@/server/http';
import { getFinanceService } from '@/server/services/finance.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const month = searchParams.get('month') ?? undefined;
    const service = await getFinanceService();
    const summary = await service.getDashboardSummary(month);
    return NextResponse.json(summary);
  } catch (error) {
    return handleRouteError(error);
  }
}
