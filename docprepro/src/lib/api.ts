import { NextResponse } from 'next/server';

export function erro(e: unknown, status = 500) {
  return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status });
}

export function ok<T extends object>(dados: T) {
  return NextResponse.json({ success: true, ...dados });
}
