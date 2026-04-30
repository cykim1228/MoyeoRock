import 'server-only';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const BCRYPT_ROUNDS = 10;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  if (!hash) return false;
  try {
    return await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}

// dev 모드 한정: APP_SECRET 미설정 시 안정적인 fallback 사용 (서버 재시작 동안만 유효).
// production에서는 명시적으로 채우지 않으면 throw — 보안 위협 방지.
const DEV_FALLBACK_SECRET = 'moyeolock-dev-fallback-secret-do-not-use-in-production';
let warnedMissingSecret = false;

function getSecret(): string {
  const s = process.env.APP_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Missing APP_SECRET');
  }
  if (!warnedMissingSecret) {
    console.warn(
      '[auth] APP_SECRET 미설정 — dev fallback 사용 중. .env.local 의 APP_SECRET 을 채워주세요.',
    );
    warnedMissingSecret = true;
  }
  return DEV_FALLBACK_SECRET;
}

export function signAccessToken(slug: string, accessHash: string): string {
  const secret = getSecret();
  return crypto.createHmac('sha256', secret).update(`${slug}:${accessHash}`).digest('hex');
}

export function verifyAccessToken(token: string, slug: string, accessHash: string): boolean {
  if (!token) return false;
  let expected: string;
  try {
    expected = signAccessToken(slug, accessHash);
  } catch {
    return false;
  }
  if (token.length !== expected.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function accessCookieName(slug: string): string {
  return `mvr_access_${slug}`;
}
