import { NextResponse } from 'next/server';
import { handleRouteError, readJsonBody } from '@/server/http';
import { createCardSchema } from '@/server/schemas';
import { getFinanceService } from '@/server/services/finance.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const service = await getFinanceService();
    const cards = await service.listCards();
    return NextResponse.json({ cards });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const input = createCardSchema.parse(await readJsonBody(request));
    const service = await getFinanceService();
    const card = await service.createLocalCard(input);
    return NextResponse.json(card, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
