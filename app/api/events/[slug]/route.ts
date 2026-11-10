import 'server-only';
import { cookies } from 'next/headers';
import { z } from 'zod';
import {
  deleteEvent,
  findEvent,
  listResponses,
  trimResponsesToRange,
  updateEvent,
} from '@/lib/repo';
import { eventToPublic, responseToPublic } from '@/lib/serialize';
import { isValidSlug } from '@/lib/slug';
import {
  accessCookieName,
  hashPassword,
  signAccessToken,
  verifyAccessToken,
  verifyPassword,
} from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/http';
import { UpdateEventSchema, DeleteEventSchema, MAX_RANGE_DAYS } from '@/lib/validation';
import { activeDates, expandDateRange } from '@/lib/dates';
import type { SlotKey } from '@/lib/types';
import { parseSlotKey } from '@/lib/dates';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ slug: string }> },
) {
  const { slug } = await ctx.params;
  if (!isValidSlug(slug)) {
    return jsonError('NOT_FOUND', '존재하지 않는 이벤트예요.', 404);
  }
  const event = await findEvent(slug);
  if (!event) return jsonError('NOT_FOUND', '존재하지 않는 이벤트예요.', 404);

  // 접근 비밀번호 게이트
  if (event.access_password_hash) {
    const cookieStore = await cookies();
    const token = cookieStore.get(accessCookieName(slug))?.value;
    if (!token || !verifyAccessToken(token, slug, event.access_password_hash)) {
      return jsonError('ACCESS_REQUIRED', '비밀번호가 필요한 이벤트예요.', 401);
    }
  }

  const responses = await listResponses(slug);
  return jsonOk({
    event: eventToPublic(event),
    responses: responses.map((r) => responseToPublic(r)),
  });
}

export async function PATCH(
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

  let input: z.infer<typeof UpdateEventSchema>;
  try {
    input = UpdateEventSchema.parse(body);
  } catch (e) {
    const msg = e instanceof z.ZodError ? (e.issues[0]?.message ?? '입력값이 올바르지 않아요.') : '입력값이 올바르지 않아요.';
    return jsonError('INVALID_INPUT', msg);
  }

  const event = await findEvent(slug);
  if (!event) return jsonError('NOT_FOUND', '존재하지 않는 이벤트예요.', 404);

  const ok = await verifyPassword(input.adminPassword, event.admin_password_hash);
  if (!ok) {
    return jsonError('ADMIN_INVALID', '비밀번호가 일치하지 않아요.', 401);
  }

  // patch가 비어있으면 검증 dry-run — 현재 상태만 반환
  const patch = input.patch ?? {};

  // granularity는 만든 후 변경 금지 — 'date' 이벤트는 time 변경도 차단
  if (event.granularity === 'date' && (patch.timeStart !== undefined || patch.timeEnd !== undefined)) {
    return jsonError('INVALID_INPUT', '날짜만 모드 이벤트는 시간을 바꿀 수 없어요.');
  }

  // 새 메타 산출
  const dateStart = patch.dateStart ?? event.date_start;
  const dateEnd = patch.dateEnd ?? event.date_end;
  const excludedDates = patch.excludedDates ?? event.excluded_dates;
  const timeStart = patch.timeStart ?? event.time_start;
  const timeEnd = patch.timeEnd ?? event.time_end;

  // 검증
  if (dateStart > dateEnd) {
    return jsonError('INVALID_INPUT', '종료일은 시작일과 같거나 이후여야 해요.');
  }
  if (timeStart >= timeEnd) {
    return jsonError('INVALID_INPUT', '종료 시간은 시작 시간보다 늦어야 해요.');
  }
  const allDates = expandDateRange(dateStart, dateEnd);
  if (allDates.length === 0) {
    return jsonError('INVALID_INPUT', '날짜 범위가 잘못됐어요.');
  }
  if (allDates.length > MAX_RANGE_DAYS) {
    return jsonError('INVALID_INPUT', `최대 ${MAX_RANGE_DAYS}일까지 선택할 수 있어요.`);
  }
  const active = activeDates(dateStart, dateEnd, excludedDates);
  if (active.length === 0) {
    return jsonError('INVALID_INPUT', '최소 1일은 남겨야 해요.');
  }

  // 접근 비밀번호 처리
  let nextAccessHash: string | null | undefined = undefined;
  if (Object.prototype.hasOwnProperty.call(patch, 'accessPassword')) {
    const v = patch.accessPassword;
    if (v === null || v === '') nextAccessHash = null;
    else if (typeof v === 'string') nextAccessHash = await hashPassword(v);
  }

  // patch 적용
  if (Object.keys(patch).length > 0) {
    await updateEvent({
      slug,
      name: patch.name,
      dateStart: patch.dateStart,
      dateEnd: patch.dateEnd,
      excludedDates: patch.excludedDates,
      timeStart: patch.timeStart,
      timeEnd: patch.timeEnd,
      accessPasswordHash: nextAccessHash,
    });
    // 응답 트리밍 (날짜/시간 범위 변경 시)
    const validDates = new Set(active);
    const isInRange = (slot: SlotKey) => {
      const p = parseSlotKey(slot);
      if (!p) return false;
      if (!validDates.has(p.date)) return false;
      if (p.hour < timeStart || p.hour >= timeEnd) return false;
      return true;
    };
    await trimResponsesToRange(slug, isInRange);
  }

  const updated = await findEvent(slug);
  if (!updated) return jsonError('NOT_FOUND', '존재하지 않는 이벤트예요.', 404);
  const responses = await listResponses(slug);

  return jsonOk({
    event: eventToPublic(updated),
    responses: responses.map((r) => responseToPublic(r)),
  });
}

export async function DELETE(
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

  let input: z.infer<typeof DeleteEventSchema>;
  try {
    input = DeleteEventSchema.parse(body);
  } catch (e) {
    const msg = e instanceof z.ZodError ? (e.issues[0]?.message ?? '입력값이 올바르지 않아요.') : '입력값이 올바르지 않아요.';
    return jsonError('INVALID_INPUT', msg);
  }

  const event = await findEvent(slug);
  if (!event) return jsonError('NOT_FOUND', '존재하지 않는 이벤트예요.', 404);
  const ok = await verifyPassword(input.adminPassword, event.admin_password_hash);
  if (!ok) {
    return jsonError('ADMIN_INVALID', '비밀번호가 일치하지 않아요.', 401);
  }
  await deleteEvent(slug);

  // 접근 쿠키도 제거
  const cookieStore = await cookies();
  cookieStore.delete(accessCookieName(slug));

  // 의도적으로 sign import는 사용 안 함 (lint 회피용 더미는 필요 없음)
  void signAccessToken;

  return jsonOk({ ok: true });
}
