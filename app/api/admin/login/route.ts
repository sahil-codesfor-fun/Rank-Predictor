import { NextRequest, NextResponse } from 'next/server';
import {
  verifyCredentials,
  generateToken,
  getClientIp,
  checkRateLimit,
  recordFailedAttempt,
  resetRateLimit,
  COOKIE_NAME,
} from '@/lib/auth/admin';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rateCheck = checkRateLimit(ip);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: rateCheck.message || 'Too many attempts. Access blocked.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required.' },
        { status: 400 }
      );
    }

    const isValid = await verifyCredentials(username, password);

    if (!isValid) {
      recordFailedAttempt(ip);
      return NextResponse.json(
        { error: 'Invalid admin credentials. Access denied.' },
        { status: 401 }
      );
    }

    // Success: reset failed attempt counter and issue secure HTTP-only cookie
    resetRateLimit(ip);
    const token = generateToken(username);

    const response = NextResponse.json({
      success: true,
      message: 'Admin authenticated successfully.',
    });

    const isProduction = process.env.NODE_ENV === 'production';

    response.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      path: '/',
      maxAge: 24 * 60 * 60, // 24 hours
    });

    return response;
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error during authentication.' },
      { status: 500 }
    );
  }
}
