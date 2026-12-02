import { NextResponse } from 'next/server';
import type { SourceType, TransactionDirection, TransactionTargetType } from '@/lib/types';
import { handleRouteError, readJsonBody } from '@/server/http';
import { createTransactionSchema } from '@/server/schemas';
import { getFinanceService } from '@/server/services/finance.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const service = await getFinanceService();
    const limitParam = searchParams.get('limit');
    const transactions = await service.listTransactions({
      targetType: (searchParams.get('targetType') as TransactionTargetType) || undefined,
      targetId: searchParams.get('targetId') || undefined,
      sourceType: (searchParams.get('sourceType') as SourceType) || undefined,
      direction: (searchParams.get('direction') as TransactionDirection) || undefined,
      search: searchParams.get('search') || undefined,
      month: searchParams.get('month') || undefined,
      from: searchParams.get('from') || undefined,
      to: searchParams.get('to') || undefined,
      limit: limitParam ? Number(limitParam) : undefined,
    });
    return NextResponse.json({ transactions });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const input = createTransactionSchema.parse(await readJsonBody(request));
    const service = await getFinanceService();
    const transaction = await service.createLocalTransaction(input);
    return NextResponse.json(transaction, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
