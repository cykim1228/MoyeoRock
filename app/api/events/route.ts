import 'server-only';
import { z } from 'zod';
import { CreateEventSchema, MAX_RANGE_DAYS } from '@/lib/validation';
import { hashPassword } from '@/lib/auth';
import { generateRandomSlug, isValidSlug } from '@/lib/slug';
import { insertEvent } from '@/lib/repo';
import { jsonError, jsonOk } from '@/lib/http';
import { activeDates, expandDateRange } from '@/lib/dates';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('INVALID_INPUT', '요청 본문을 읽을 수 없어요.');
  }

  let input: z.infer<typeof CreateEventSchema>;
  try {
    input = CreateEventSchema.parse(body);
  } catch (e) {
    const msg = e instanceof z.ZodError ? (e.issues[0]?.message ?? '입력값이 올바르지 않아요.') : '입력값이 올바르지 않아요.';
    return jsonError('INVALID_INPUT', msg);
  }

  // 추가 검증: 날짜 범위 MAX_RANGE_DAYS일 / 활성 날짜 1일 이상
  const allDates = expandDateRange(input.dateStart, input.dateEnd);
  if (allDates.length === 0) {
    return jsonError('INVALID_INPUT', '날짜 범위가 잘못됐어요.');
  }
  if (allDates.length > MAX_RANGE_DAYS) {
    return jsonError('INVALID_INPUT', `최대 ${MAX_RANGE_DAYS}일까지 선택할 수 있어요.`);
  }
  const active = activeDates(input.dateStart, input.dateEnd, input.excludedDates);
  if (active.length === 0) {
    return jsonError('INVALID_INPUT', '최소 1일은 남겨야 해요.');
  }

  const userSlug = input.slug?.trim() ? input.slug.trim() : '';
  const adminHash = await hashPassword(input.adminPassword);
  const accessHash = input.accessPassword
    ? await hashPassword(input.accessPassword)
    : null;

  // 슬러그 결정
  if (userSlug) {
    if (!isValidSlug(userSlug)) {
      return jsonError('INVALID_INPUT', '링크는 영문/숫자/하이픈/밑줄 3~32자로 입력해주세요.');
    }
    try {
      await insertEvent({
        slug: userSlug,
        name: input.name,
        dateStart: input.dateStart,
        dateEnd: input.dateEnd,
        excludedDates: input.excludedDates,
        timeStart: input.timeStart,
        timeEnd: input.timeEnd,
        granularity: input.granularity,
        accessPasswordHash: accessHash,
        adminPasswordHash: adminHash,
      });
      return jsonOk({ slug: userSlug });
    } catch (err) {
      if (err instanceof Error && err.message === 'SLUG_TAKEN') {
        return jsonError('SLUG_TAKEN', '이미 사용 중인 링크예요.', 409);
      }
      console.error('[POST /api/events] insert failed', err);
      return jsonError('IO_ERROR', '잠시 후 다시 시도해주세요.', 500);
    }
  }

  // 자동 생성: 최대 5회 재시도
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = generateRandomSlug();
    try {
      await insertEvent({
        slug,
        name: input.name,
        dateStart: input.dateStart,
        dateEnd: input.dateEnd,
        excludedDates: input.excludedDates,
        timeStart: input.timeStart,
        timeEnd: input.timeEnd,
        granularity: input.granularity,
        accessPasswordHash: accessHash,
        adminPasswordHash: adminHash,
      });
      return jsonOk({ slug });
    } catch (err) {
      if (err instanceof Error && err.message === 'SLUG_TAKEN') {
        continue;
      }
      console.error('[POST /api/events] insert(auto) failed', err);
      return jsonError('IO_ERROR', '잠시 후 다시 시도해주세요.', 500);
    }
  }
  return jsonError('IO_ERROR', '링크 자동 생성에 실패했어요. 직접 입력해주세요.', 500);
}
