import crypto from 'crypto';
import { NextRequest } from 'next/server';

export const COOKIE_NAME = 'rp_admin_token';

// In-memory rate limiting to prevent brute-force attacks
interface RateLimitEntry {
  attempts: number;
  blockedUntil: number;
}
const rateLimits = new Map<string, RateLimitEntry>();

function getAdminUsername(): string {
  return process.env.ADMIN_USERNAME ? process.env.ADMIN_USERNAME.trim() : '';
}

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD ? process.env.ADMIN_PASSWORD.trim() : '';
}

function getAdminSecret(): string {
  return (
    (process.env.ADMIN_SECRET && process.env.ADMIN_SECRET.trim()) ||
    getAdminPassword() ||
    ''
  );
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return '127.0.0.1';
}

export function checkRateLimit(ip: string): { allowed: boolean; message?: string } {
  const now = Date.now();
  const entry = rateLimits.get(ip);
  if (entry && entry.blockedUntil > now) {
    const minutes = Math.ceil((entry.blockedUntil - now) / 60000);
    return {
      allowed: false,
      message: `Too many failed login attempts. Locked out for ${minutes} minute(s).`,
    };
  }
  return { allowed: true };
}

export function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const entry = rateLimits.get(ip) || { attempts: 0, blockedUntil: 0 };
  entry.attempts += 1;
  if (entry.attempts >= 5) {
    entry.blockedUntil = now + 15 * 60 * 1000; // 15 minute lockout
    entry.attempts = 0;
  }
  rateLimits.set(ip, entry);
}

export function resetRateLimit(ip: string): void {
  rateLimits.delete(ip);
}

/**
 * Constant-time string equality to prevent timing attacks
 */
function safeEqual(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyCredentials(user: string, pass: string): boolean {
  const expectedUser = getAdminUsername();
  const expectedPass = getAdminPassword();

  // If credentials are not configured in .env, deny access for security
  if (!expectedUser || !expectedPass) {
    console.error('Security alert: ADMIN_USERNAME or ADMIN_PASSWORD is not configured in .env.');
    return false;
  }

  if (!user || !pass) return false;
  return safeEqual(user.trim(), expectedUser) && safeEqual(pass, expectedPass);
}

export function generateToken(username: string): string {
  const secret = getAdminSecret();
  if (!secret) {
    throw new Error('ADMIN_SECRET or ADMIN_PASSWORD must be defined in .env to generate authentication tokens.');
  }

  const payload = {
    sub: username,
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + 24 * 60 * 60 * 1000, // 24-hour expiration
  };
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64url');
  return `${data}.${signature}`;
}

export function verifyToken(token: string): boolean {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return false;
  }

  const secret = getAdminSecret();
  if (!secret) return false;

  try {
    const [data, signature] = token.split('.');
    if (!data || !signature) return false;

    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(data)
      .digest('base64url');

    if (!safeEqual(signature, expectedSig)) {
      return false;
    }

    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8'));
    if (!payload.exp || Date.now() > payload.exp) {
      return false;
    }
    if (payload.role !== 'admin') {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Authorizes the request: checks both HTTP-only cookie and Authorization header
 */
export function isAuthenticatedAdmin(req: NextRequest): boolean {
  const cookieToken = req.cookies.get(COOKIE_NAME)?.value;
  if (cookieToken && verifyToken(cookieToken)) {
    return true;
  }

  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    if (verifyToken(token)) {
      return true;
    }
  }

  return false;
}
