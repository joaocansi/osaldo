import { NextResponse } from 'next/server';
import { handleRouteError, readJsonBody } from '@/server/http';
import { updateAccountSchema } from '@/server/schemas';
import { getFinanceService } from '@/server/services/finance.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const input = updateAccountSchema.parse(await readJsonBody(request));
    const service = await getFinanceService();
    const account = await service.updateLocalAccount(id, input);
    return NextResponse.json(account);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const service = await getFinanceService();
    await service.deleteLocalAccount(id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleRouteError(error);
  }
}
