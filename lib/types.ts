// 모여락 타입 모델 — DB row 타입(서버 전용)과 클라이언트 응답 타입을 분리.

export type SlotKey = string; // "YYYY-MM-DD@HH" — HH는 0~23 (2자리)

// ── DB row 타입 (서버 전용) ──────────────────────────────
export interface EventRow {
  slug: string;
  name: string;
  date_start: string;          // YYYY-MM-DD
  date_end: string;            // YYYY-MM-DD
  excluded_dates: string[];    // YYYY-MM-DD[]
  time_start: number;          // 0~23
  time_end: number;            // 1~24 (exclusive)
  access_password_hash: string | null;
  admin_password_hash: string;
  created_at: string;          // 'YYYY-MM-DD HH:MM:SS.fff' (DATETIME(3), dateStrings:true)
  updated_at: string;
}

export interface ResponseRow {
  id: number;
  event_slug: string;
  name: string;
  email: string;               // normalized lowercase
  available_slots: SlotKey[];
  unavailable_slots: SlotKey[];
  submitted_at: string;        // 'YYYY-MM-DD HH:MM:SS.fff'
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
  hasAccessPassword: boolean;  // 해시 노출 대신 boolean
  createdAt: number;
  updatedAt: number;
}

export interface ResponsePublic {
  name: string;
  emailMasked: string;         // ab***@gmail.com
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
  slug?: string;               // 비어있으면 자동 생성
  accessPassword?: string;     // 평문 — 서버에서 즉시 해시
  adminPassword: string;       // 평문
}

export interface SubmitResponseInput {
  name: string;
  email: string;               // 평문 — 서버에서 normalize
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
