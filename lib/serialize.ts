import type { EventPublic, EventRow, ResponsePublic, ResponseRow } from './types';
import { maskEmail } from './email';

/**
 * MySQL DATETIME(3) 문자열('YYYY-MM-DD HH:MM:SS.fff', 서버 UTC)을 unix ms로.
 * mysql2 pool의 timezone:'Z' 설정 + dateStrings:true 결과를 UTC로 해석해야 한다.
 */
function dateTimeStringToMs(s: string): number {
  if (!s) return 0;
  // 'YYYY-MM-DD HH:MM:SS' or 'YYYY-MM-DD HH:MM:SS.fff' → ISO with explicit UTC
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
    availableSlots: row.available_slots ?? [],
    unavailableSlots: row.unavailable_slots ?? [],
    submittedAt: dateTimeStringToMs(row.submitted_at),
    updatedAt: dateTimeStringToMs(row.updated_at),
    isMine: isMine || undefined,
  };
}
