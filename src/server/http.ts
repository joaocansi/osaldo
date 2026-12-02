import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { DomainError } from './errors';

export async function readJsonBody<T = unknown>(request: Request): Promise<T> {
  const text = await request.text();
  if (!text.trim()) return {} as T;
  return JSON.parse(text) as T;
}

export function handleRouteError(error: unknown): NextResponse {
  if (error instanceof DomainError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: firstIssue?.message || 'Dados inválidos na requisição.',
          details: error.issues,
        },
      },
      { status: 400 }
    );
  }

  console.error('[Verda Serverless API Error]', error);
  return NextResponse.json(
    {
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Ocorreu um erro interno no servidor. Tente novamente em instantes.',
      },
    },
    { status: 500 }
  );
}
