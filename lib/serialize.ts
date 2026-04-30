import type { EventPublic, EventRow, ResponsePublic, ResponseRow } from './types';
import { maskEmail } from './email';

/**
 * 타임스탬프 문자열 → unix ms.
 * Prisma는 TIMESTAMP(3) 컬럼을 JS Date로 반환하고, repo 계층에서 ISO 8601
 * 문자열('YYYY-MM-DDTHH:MM:SS.fffZ')로 변환한다. 만일 공백 구분자/Z 누락 변형이
 * 들어와도 안전하게 파싱하도록 방어 코드를 유지한다.
 */
function dateTimeStringToMs(s: string): number {
  if (!s) return 0;
  const iso = s.includes('T') ? s : s.replace(' ', 'T');
  const withZ = /[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`;
  const ms = Date.parse(withZ);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * 단일 진입점 — 비밀번호 해시 / 원본 이메일을 절대 클라이언트로 보내지 않는다.
 */
export function eventToPublic(row: EventRow): EventPublic {
  return {
    slug: row.slug,
    name: row.name,
    dateStart: row.date_start,
    dateEnd: row.date_end,
    excludedDates: row.excluded_dates ?? [],
    timeStart: row.time_start,
    timeEnd: row.time_end,
    granularity: row.granularity ?? 'hour',
    hasAccessPassword: !!row.access_password_hash,
    createdAt: dateTimeStringToMs(row.created_at),
    updatedAt: dateTimeStringToMs(row.updated_at),
  };
}

export function responseToPublic(
  row: ResponseRow,
  myEmailNormalized?: string,
): ResponsePublic {
  const isMine = !!myEmailNormalized && row.email === myEmailNormalized;
  return {
    name: row.name,
    emailMasked: maskEmail(row.email),
    mode: row.mode,
    availableSlots: row.available_slots ?? [],
    unavailableSlots: row.unavailable_slots ?? [],
    submittedAt: dateTimeStringToMs(row.submitted_at),
    updatedAt: dateTimeStringToMs(row.updated_at),
    isMine: isMine || undefined,
  };
}
