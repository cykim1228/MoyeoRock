import { NextResponse } from 'next/server';

export function jsonError(code: string, message: string, status = 400) {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export function jsonOk<T>(payload: T, init?: ResponseInit) {
  const headers = new Headers(init?.headers);
  if (!headers.has('Cache-Control')) headers.set('Cache-Control', 'no-store');
  return NextResponse.json(payload, { ...init, headers });
}
