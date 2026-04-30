import 'server-only';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { findEvent, listResponses, upsertResponse } from '@/lib/repo';
import { eventToPublic, responseToPublic } from '@/lib/serialize';
import { isValidSlug } from '@/lib/slug';
import { accessCookieName, verifyAccessToken } from '@/lib/auth';
import { SubmitResponseSchema } from '@/lib/validation';
import { jsonError, jsonOk } from '@/lib/http';
import { trimSlotsToRange } from '@/lib/dates';
import { normalizeEmail } from '@/lib/email';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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

  let input: z.infer<typeof SubmitResponseSchema>;
  try {
    input = SubmitResponseSchema.parse(body);
  } catch (e) {
    const msg = e instanceof z.ZodError ? (e.issues[0]?.message ?? '입력값이 올바르지 않아요.') : '입력값이 올바르지 않아요.';
    return jsonError('INVALID_INPUT', msg);
  }

  const event = await findEvent(slug);
  if (!event) return jsonError('NOT_FOUND', '존재하지 않는 이벤트예요.', 404);

  // 접근 게이트 확인
  if (event.access_password_hash) {
    const cookieStore = await cookies();
    const token = cookieStore.get(accessCookieName(slug))?.value;
    if (!token || !verifyAccessToken(token, slug, event.access_password_hash)) {
      return jsonError('ACCESS_REQUIRED', '비밀번호가 필요한 이벤트예요.', 401);
    }
  }

  // 슬롯 트리밍 — 메타가 변경된 경우 범위 밖 슬롯 제거
  const trimAvail = trimSlotsToRange(input.availableSlots, {
    dateStart: event.date_start,
    dateEnd: event.date_end,
    excludedDates: event.excluded_dates,
    timeStart: event.time_start,
    timeEnd: event.time_end,
  });
  const trimUnavail = trimSlotsToRange(input.unavailableSlots, {
    dateStart: event.date_start,
    dateEnd: event.date_end,
    excludedDates: event.excluded_dates,
    timeStart: event.time_start,
    timeEnd: event.time_end,
  });
  // 두 셋 상호 배타 보장 (서버 단에서도 한 번 더)
  const availSet = new Set(trimAvail);
  const finalUnavail = trimUnavail.filter((s) => !availSet.has(s));

  const email = normalizeEmail(input.email);
  await upsertResponse({
    slug,
    name: input.name.trim(),
    email,
    mode: input.mode,
    availableSlots: Array.from(availSet),
    unavailableSlots: finalUnavail,
  });

  const responses = await listResponses(slug);
  return jsonOk({
    event: eventToPublic(event),
    responses: responses.map((r) => responseToPublic(r, email)),
  });
}
