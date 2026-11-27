import { NextRequest, NextResponse } from 'next/server';
import { isAuthenticatedAdmin } from '@/lib/auth/admin';

export async function GET(req: NextRequest) {
  const isAuth = isAuthenticatedAdmin(req);
  return NextResponse.json({
    authenticated: isAuth,
  });
}
