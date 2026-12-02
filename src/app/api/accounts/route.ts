import { NextResponse } from 'next/server';
import { handleRouteError, readJsonBody } from '@/server/http';
import { createAccountSchema } from '@/server/schemas';
import { getFinanceService } from '@/server/services/finance.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const service = await getFinanceService();
    const accounts = await service.listAccounts();
    return NextResponse.json({ accounts });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const input = createAccountSchema.parse(await readJsonBody(request));
    const service = await getFinanceService();
    const account = await service.createLocalAccount(input);
    return NextResponse.json(account, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
