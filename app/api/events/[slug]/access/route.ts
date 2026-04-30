import 'server-only';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { findEvent } from '@/lib/repo';
import {
  accessCookieName,
  signAccessToken,
  verifyPassword,
} from '@/lib/auth';
import { isValidSlug } from '@/lib/slug';
import { AccessPasswordSchema } from '@/lib/validation';
import { jsonError, jsonOk } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ONE_DAY_S = 60 * 60 * 24;

export async function POST(
  req: Request,
  ctx: { params: Promise<{ slug: string }> },
) {
  const { slug } = await ctx.params;
  if (!isValidSlug(slug)) {
    return jsonError('NOT_FOUND', '존재하지 않는 이벤트예요.', 404);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('INVALID_INPUT', '요청 본문을 읽을 수 없어요.');
  }

  let input: z.infer<typeof AccessPasswordSchema>;
  try {
    input = AccessPasswordSchema.parse(body);
  } catch (e) {
    const msg = e instanceof z.ZodError ? (e.issues[0]?.message ?? '입력값이 올바르지 않아요.') : '입력값이 올바르지 않아요.';
    return jsonError('INVALID_INPUT', msg);
  }

  const event = await findEvent(slug);
  if (!event) return jsonError('NOT_FOUND', '존재하지 않는 이벤트예요.', 404);

  // 접근 비밀번호가 설정되지 않은 이벤트면 그냥 ok 반환 (가드 우회 방지)
  if (!event.access_password_hash) {
    return jsonOk({ ok: true });
  }

  const ok = await verifyPassword(input.accessPassword, event.access_password_hash);
  if (!ok) {
    return jsonError('ACCESS_INVALID', '비밀번호가 일치하지 않아요.', 401);
  }

  const token = signAccessToken(slug, event.access_password_hash);
  const cookieStore = await cookies();
  cookieStore.set(accessCookieName(slug), token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: ONE_DAY_S,
    secure: process.env.NODE_ENV === 'production',
  });

  return jsonOk({ ok: true });
}
