import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'verda-finance-next-serverless',
    timestamp: new Date().toISOString(),
  });
}
