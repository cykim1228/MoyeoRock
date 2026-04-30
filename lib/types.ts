// 모여락 타입 모델 — DB row 타입(서버 전용)과 클라이언트 응답 타입을 분리.

export type SlotKey = string; // "YYYY-MM-DD@HH" — HH는 0~23 (2자리)

/**
 * 이벤트의 시간 단위.
 * - 'hour' (기본): 시간대(timeStart~timeEnd)를 1시간 단위 그리드로 응답
 * - 'date'       : 날짜만 정함. timeStart=0 / timeEnd=24 로 강제, 슬롯키는 `YYYY-MM-DD@00`로 통일
 *                  → 각 날짜에 단 한 개의 슬롯만 존재. 집계 로직(score.ts)은 변경 없이 그대로 동작.
 *
 * 이벤트 생성 후에는 변경 불가 (시간 데이터의 의미가 달라지므로).
 */
export type Granularity = 'hour' | 'date';

/**
 * 응답자가 선택한 표시 방식 (두 모드 완전 대칭).
 * - 'available'  : availableSlots에 명시한 셀만 가능 vote, 그 외 active 셀은 자동 불가 vote
 * - 'unavailable': unavailableSlots에 명시한 셀만 불가 vote, 그 외 active 셀은 자동 가능 vote
 *
 * 자동 보완은 lib/score.ts:aggregateSlots 에서 mode 기준으로 처리한다.
 */
export type ResponseMode = 'available' | 'unavailable';

// ── DB row 타입 (서버 전용) ──────────────────────────────
export interface EventRow {
  slug: string;
  name: string;
  date_start: string;          // YYYY-MM-DD
  date_end: string;            // YYYY-MM-DD
  excluded_dates: string[];    // YYYY-MM-DD[]
  time_start: number;          // 0~23
  time_end: number;            // 1~24 (exclusive)
  granularity: Granularity;    // 'hour' | 'date'
  access_password_hash: string | null;
  admin_password_hash: string;
  created_at: string;          // ISO 8601 ('2026-04-30T12:34:56.000Z')
  updated_at: string;
}

export interface ResponseRow {
  id: number;
  event_slug: string;
  name: string;
  email: string;               // normalized lowercase
  mode: ResponseMode;          // 'available' | 'unavailable'
  available_slots: SlotKey[];
  unavailable_slots: SlotKey[];
  submitted_at: string;        // ISO 8601
  updated_at: string;
}

// ── 클라이언트 응답 타입 (해시 / 원본 이메일 노출 금지) ──────
export interface EventPublic {
  slug: string;
  name: string;
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  timeStart: number;
  timeEnd: number;
  granularity: Granularity;    // 클라이언트 분기용
  hasAccessPassword: boolean;  // 해시 노출 대신 boolean
  createdAt: number;
  updatedAt: number;
}

export interface ResponsePublic {
  name: string;
  emailMasked: string;         // ab***@gmail.com
  mode: ResponseMode;          // 'available' | 'unavailable'
  availableSlots: SlotKey[];
  unavailableSlots: SlotKey[];
  submittedAt: number;
  updatedAt: number;
  isMine?: boolean;
}

// ── 입력 DTO ──────────────────────────────────────────
export interface CreateEventInput {
  name: string;
  dateStart: string;           // YYYY-MM-DD
  dateEnd: string;             // YYYY-MM-DD
  excludedDates: string[];
  timeStart: number;
  timeEnd: number;
  granularity?: Granularity;   // 기본 'hour'. 'date'면 timeStart=0/timeEnd=24로 강제
  slug?: string;               // 비어있으면 자동 생성
  accessPassword?: string;     // 평문 — 서버에서 즉시 해시
  adminPassword: string;       // 평문
}

export interface SubmitResponseInput {
  name: string;
  email: string;               // 평문 — 서버에서 normalize
  mode: ResponseMode;          // 'available' | 'unavailable'
  availableSlots: SlotKey[];
  unavailableSlots: SlotKey[];
}

export interface UpdateEventInput {
  adminPassword: string;
  patch?: {
    name?: string;
    dateStart?: string;
    dateEnd?: string;
    excludedDates?: string[];
    timeStart?: number;
    timeEnd?: number;
    accessPassword?: string | null;  // null = 접근 비밀번호 해제
  };
}

// ── 에러 ─────────────────────────────────────────────
export interface ApiError {
  error: { code: string; message: string };
}

// ── 공개 응답 ────────────────────────────────────────
export interface EventViewResponse {
  event: EventPublic;
  responses: ResponsePublic[];
}
