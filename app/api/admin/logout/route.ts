import { NextResponse } from 'next/server';
import { COOKIE_NAME } from '@/lib/auth/admin';

export async function POST() {
  const response = NextResponse.json({
    success: true,
    message: 'Admin session terminated successfully.',
  });

  response.cookies.set({
    name: COOKIE_NAME,
    value: '',
    httpOnly: true,
    expires: new Date(0),
    path: '/',
  });

  return response;
}
