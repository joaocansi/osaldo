import { NextResponse } from 'next/server';
import { handleRouteError } from '@/server/http';
import { getFinanceService } from '@/server/services/finance.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const service = await getFinanceService();
    const bills = await service.listBillsByCard(id);
    return NextResponse.json({ bills });
  } catch (error) {
    return handleRouteError(error);
  }
}
