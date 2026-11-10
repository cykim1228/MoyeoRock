import { z } from 'zod';

// 슬러그 정규식: 영문/숫자/하이픈/밑줄, 3~32자
export const SLUG_REGEX = /^[a-zA-Z0-9_-]{3,32}$/;

// SlotKey 정규식: YYYY-MM-DD@HH (HH는 00~23)
export const SLOT_REGEX = /^\d{4}-\d{2}-\d{2}@(0\d|1\d|2[0-3])$/;

// YYYY-MM-DD 정규식
export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// 이벤트 날짜 범위 상한 (dateStart~dateEnd 포함 일수). 클라이언트/서버 공용 단일 상수.
export const MAX_RANGE_DAYS = 60;

const dateStr = z.string().regex(DATE_REGEX, 'YYYY-MM-DD 형식이어야 해요');
const slotKey = z.string().regex(SLOT_REGEX, '슬롯 키 형식이 잘못되었어요');

/**
 * 로컬 자정 기준 오늘 — `YYYY-MM-DD`.
 * 클라이언트/서버 양쪽에서 사용 가능 (Date 객체만 사용, 타임존 변환 없음).
 * 클라이언트는 사용자 OS 타임존 자정, 서버는 서버 타임존 자정 — 단순 사전식 비교를 위한 today 문자열을 만든다.
 */
export function todayLocalISODate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const CreateEventSchema = z.object({
  name: z.string().trim().min(1, '약속 이름을 입력해주세요').max(120, '약속 이름은 120자까지 가능해요'),
  dateStart: dateStr,
  dateEnd: dateStr,
  excludedDates: z.array(dateStr).max(MAX_RANGE_DAYS).default([]),
  timeStart: z.number().int().min(0).max(23),
  timeEnd: z.number().int().min(1).max(24),
  granularity: z.enum(['hour', 'date']).default('hour'),
  slug: z.string().regex(SLUG_REGEX, '영문/숫자/하이픈/밑줄, 3~32자').optional().or(z.literal('')),
  accessPassword: z.string().optional().or(z.literal('')),
  adminPassword: z.string().min(1, '관리 비밀번호를 입력해주세요').max(72, '비밀번호는 72자까지 가능해요'),
}).transform((d) => {
  // 'date' granularity: timeStart=0, timeEnd=1로 정규화 (입력값 무시).
  // 각 날짜에 슬롯 1개(`YYYY-MM-DD@00`)만 존재해야 score/aggregateSlots 동점 정렬이
  // 첫날 0/1/2시로 쏠리지 않는다. expandHours(0, 1) === [0].
  if (d.granularity === 'date') {
    return { ...d, timeStart: 0, timeEnd: 1 };
  }
  return d;
}).refine((d) => d.timeStart < d.timeEnd, {
  message: '종료 시간은 시작 시간보다 늦어야 해요',
  path: ['timeEnd'],
}).refine((d) => d.dateStart >= todayLocalISODate(), {
  message: '시작일은 오늘 이후로 골라주세요',
  path: ['dateStart'],
}).refine((d) => d.dateStart <= d.dateEnd, {
  message: '종료일은 시작일과 같거나 이후여야 해요',
  path: ['dateEnd'],
});

export const SubmitResponseSchema = z.object({
  name: z.string().trim().min(1, '이름을 입력해주세요').max(60, '이름은 60자까지 가능해요'),
  email: z.string().trim().toLowerCase().email('올바른 이메일을 입력해주세요').max(254),
  mode: z.enum(['available', 'unavailable']),
  availableSlots: z.array(slotKey).max(MAX_RANGE_DAYS * 24),
  unavailableSlots: z.array(slotKey).max(MAX_RANGE_DAYS * 24),
});

export const AccessPasswordSchema = z.object({
  accessPassword: z.string().min(1, '비밀번호를 입력해주세요'),
});

// granularity는 만든 후 변경 금지 (시간 데이터의 의미가 달라지므로 patch 스키마에서 제외)
export const UpdateEventSchema = z.object({
  adminPassword: z.string().min(1, '관리 비밀번호를 입력해주세요'),
  patch: z.object({
    name: z.string().trim().min(1).max(120).optional(),
    dateStart: dateStr.optional(),
    dateEnd: dateStr.optional(),
    excludedDates: z.array(dateStr).max(MAX_RANGE_DAYS).optional(),
    timeStart: z.number().int().min(0).max(23).optional(),
    timeEnd: z.number().int().min(1).max(24).optional(),
    accessPassword: z.union([z.string(), z.null()]).optional(),
  }).optional(),
});

export const DeleteEventSchema = z.object({
  adminPassword: z.string().min(1, '관리 비밀번호를 입력해주세요'),
});

// ── /new multi-step 부분 스키마 ────────────────────────────────
// 각 step의 "다음" 활성 조건을 표현. 전체 CreateEventSchema와는 별개로,
// 클라이언트 step 진행 가드용으로 사용한다. (서버 검증은 CreateEventSchema 사용)

export const StepNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, '약속 이름을 적어주세요')
    .max(80, '이름이 너무 길어요 (최대 80자)'),
});

export const StepDatesSchema = z
  .object({
    dateStart: z.string().regex(DATE_REGEX, '시작일을 골라주세요'),
    dateEnd: z.string().regex(DATE_REGEX, '종료일을 골라주세요'),
    excludedDates: z.array(dateStr).default([]),
  })
  .refine((d) => d.dateStart >= todayLocalISODate(), {
    message: '시작일은 오늘 이후로 골라주세요',
    path: ['dateStart'],
  })
  .refine((d) => d.dateStart <= d.dateEnd, {
    message: '종료일은 시작일과 같거나 이후여야 해요',
    path: ['dateEnd'],
  });

// granularity 'date' 모드는 시간 검증을 스킵 (timeStart/timeEnd는 0/24로 강제됨)
export const StepTimesSchema = z
  .object({
    granularity: z.enum(['hour', 'date']).default('hour'),
    timeStart: z.number().int().min(0).max(23),
    timeEnd: z.number().int().min(1).max(24),
  })
  .refine((d) => d.granularity === 'date' || d.timeStart < d.timeEnd, {
    message: '종료 시간은 시작 시간보다 늦어야 해요',
    path: ['timeEnd'],
  });

export const StepLinkSchema = z
  .object({
    slugMode: z.enum(['auto', 'custom']),
    slug: z.string().default(''),
  })
  .refine(
    (d) => d.slugMode === 'auto' || SLUG_REGEX.test(d.slug.trim()),
    {
      message: '영문, 숫자, 하이픈, 밑줄만 사용해 3~32자로 적어주세요',
      path: ['slug'],
    },
  );

export const StepReviewSchema = z.object({
  accessPassword: z.string().default(''),
  adminPassword: z.string().min(1, '관리 비밀번호를 적어주세요'),
});
