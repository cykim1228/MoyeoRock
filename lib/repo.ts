/**
 * 모여락 DB 접근 계층 — API Routes / Server 영역에서만 import.
 *
 * Prisma Client API 기반. 외부로 노출되는 EventRow / ResponseRow 형태는 mysql 시절과
 * 동일하게 유지하여 lib/serialize.ts 등 호출부 변경을 최소화한다.
 *  - DATE → 'YYYY-MM-DD'
 *  - TIMESTAMP(3) → ISO 8601 문자열 ('2026-04-30T12:34:56.000Z')
 *  - JSON → 이미 객체 (Prisma)
 */
import 'server-only';
import { Prisma, type Event as DbEvent, type Response as DbResponse } from '@prisma/client';
import { prisma } from './prisma';
import type { EventRow, Granularity, ResponseMode, ResponseRow, SlotKey } from './types';

// ── 변환 헬퍼 ─────────────────────────────────────────────
function toDateString(d: Date): string {
  // Postgres DATE 컬럼 → JS Date (UTC 자정). 'YYYY-MM-DD' 형식으로 직렬화.
  const yyyy = d.getUTCFullYear().toString().padStart(4, '0');
  const mm = (d.getUTCMonth() + 1).toString().padStart(2, '0');
  const dd = d.getUTCDate().toString().padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function toIso(d: Date): string {
  return d.toISOString();
}

function toEventRow(e: DbEvent): EventRow {
  // granularity 컬럼이 없는 레거시 행은 'hour' 폴백 (마이그레이션 default와 동치)
  const granularity: Granularity = e.granularity === 'date' ? 'date' : 'hour';
  return {
    slug: e.slug,
    name: e.name,
    date_start: toDateString(e.dateStart),
    date_end: toDateString(e.dateEnd),
    excluded_dates: Array.isArray(e.excludedDates) ? (e.excludedDates as string[]) : [],
    time_start: e.timeStart,
    time_end: e.timeEnd,
    granularity,
    access_password_hash: e.accessPasswordHash ?? null,
    admin_password_hash: e.adminPasswordHash,
    created_at: toIso(e.createdAt),
    updated_at: toIso(e.updatedAt),
  };
}

function toResponseRow(r: DbResponse): ResponseRow {
  // mode 컬럼은 VARCHAR(16)이지만 도메인 enum은 'available' | 'unavailable' 두 값만.
  // 미상치(레거시/오염) 값은 'available'로 폴백 — 기존 데이터(컬럼 추가 시 default)와 동치.
  const mode: ResponseMode = r.mode === 'unavailable' ? 'unavailable' : 'available';
  return {
    id: Number(r.id), // BigInt → number. 클라이언트 노출 금지(직렬화에서 제외됨).
    event_slug: r.eventSlug,
    name: r.name,
    email: r.email,
    mode,
    available_slots: Array.isArray(r.availableSlots) ? (r.availableSlots as SlotKey[]) : [],
    unavailable_slots: Array.isArray(r.unavailableSlots) ? (r.unavailableSlots as SlotKey[]) : [],
    submitted_at: toIso(r.submittedAt),
    updated_at: toIso(r.updatedAt),
  };
}

// Postgres DATE 컬럼에 'YYYY-MM-DD' 문자열을 안전하게 넣기 위해 UTC 자정 Date로 변환.
function dateOnly(s: string): Date {
  return new Date(`${s}T00:00:00.000Z`);
}

// ── 조회 ──────────────────────────────────────────────────
export async function findEvent(slug: string): Promise<EventRow | null> {
  const row = await prisma.event.findUnique({ where: { slug } });
  return row ? toEventRow(row) : null;
}

export async function listResponses(slug: string): Promise<ResponseRow[]> {
  const rows = await prisma.response.findMany({
    where: { eventSlug: slug },
    orderBy: { updatedAt: 'desc' },
  });
  return rows.map(toResponseRow);
}

// ── 이벤트 INSERT / UPDATE / DELETE ───────────────────────
export interface InsertEventArgs {
  slug: string;
  name: string;
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  timeStart: number;
  timeEnd: number;
  granularity: Granularity;
  accessPasswordHash: string | null;
  adminPasswordHash: string;
}

/** PK(slug) 충돌 시 'SLUG_TAKEN' 식별자 throw */
export async function insertEvent(args: InsertEventArgs): Promise<void> {
  const now = new Date();
  // 'date' granularity 안전망: validation을 통과해도 한 번 더 timeStart=0, timeEnd=1로 강제.
  // expandHours(0, 1) === [0] → 각 날짜에 단일 슬롯(`@00`). 점수 동점 시 첫날 0/1/2시 독점 방지.
  const isDate = args.granularity === 'date';
  const timeStart = isDate ? 0 : args.timeStart;
  const timeEnd = isDate ? 1 : args.timeEnd;
  try {
    await prisma.event.create({
      data: {
        slug: args.slug,
        name: args.name,
        dateStart: dateOnly(args.dateStart),
        dateEnd: dateOnly(args.dateEnd),
        excludedDates: args.excludedDates,
        timeStart,
        timeEnd,
        granularity: args.granularity,
        accessPasswordHash: args.accessPasswordHash,
        adminPasswordHash: args.adminPasswordHash,
        createdAt: now,
        updatedAt: now,
      },
    });
  } catch (err) {
    if (isUniqueConstraint(err)) {
      throw new Error('SLUG_TAKEN');
    }
    throw err;
  }
}

function isUniqueConstraint(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002'
  );
}

export async function deleteEvent(slug: string): Promise<boolean> {
  try {
    await prisma.event.delete({ where: { slug } });
    return true;
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2025'
    ) {
      return false;
    }
    throw err;
  }
}

export interface UpdateEventArgs {
  slug: string;
  name?: string;
  dateStart?: string;
  dateEnd?: string;
  excludedDates?: string[];
  timeStart?: number;
  timeEnd?: number;
  accessPasswordHash?: string | null; // undefined = 변경 안 함, null = 해제, string = 새 해시
}

export async function updateEvent(args: UpdateEventArgs): Promise<void> {
  const data: Prisma.EventUpdateInput = {
    updatedAt: new Date(),
  };
  if (args.name !== undefined) data.name = args.name;
  if (args.dateStart !== undefined) data.dateStart = dateOnly(args.dateStart);
  if (args.dateEnd !== undefined) data.dateEnd = dateOnly(args.dateEnd);
  if (args.excludedDates !== undefined) {
    data.excludedDates = args.excludedDates;
  }
  if (args.timeStart !== undefined) data.timeStart = args.timeStart;
  if (args.timeEnd !== undefined) data.timeEnd = args.timeEnd;
  if (args.accessPasswordHash !== undefined) {
    data.accessPasswordHash = args.accessPasswordHash;
  }

  await prisma.event.update({ where: { slug: args.slug }, data });
}

// ── 응답 UPSERT ───────────────────────────────────────────
export interface UpsertResponseArgs {
  slug: string;
  name: string;
  email: string; // 이미 정규화된 값
  mode: ResponseMode;
  availableSlots: SlotKey[];
  unavailableSlots: SlotKey[];
}

export async function upsertResponse(args: UpsertResponseArgs): Promise<void> {
  const now = new Date();
  await prisma.response.upsert({
    where: {
      uniq_event_user: { eventSlug: args.slug, email: args.email },
    },
    create: {
      eventSlug: args.slug,
      name: args.name,
      email: args.email,
      mode: args.mode,
      availableSlots: args.availableSlots,
      unavailableSlots: args.unavailableSlots,
      submittedAt: now,
      updatedAt: now,
    },
    update: {
      name: args.name,
      mode: args.mode,
      availableSlots: args.availableSlots,
      unavailableSlots: args.unavailableSlots,
      updatedAt: now,
      // submittedAt은 보존 (재제출 시에도 최초 제출 시각 유지)
    },
  });
}

/** 메타 변경 시 응답들의 슬롯을 새 범위에 맞춰 트리밍 */
export async function trimResponsesToRange(
  slug: string,
  isInRange: (slot: SlotKey) => boolean,
): Promise<void> {
  const rows = await prisma.response.findMany({
    where: { eventSlug: slug },
    select: { id: true, availableSlots: true, unavailableSlots: true },
  });
  for (const r of rows) {
    const avail = (Array.isArray(r.availableSlots) ? (r.availableSlots as SlotKey[]) : [])
      .filter(isInRange);
    const unavail = (Array.isArray(r.unavailableSlots) ? (r.unavailableSlots as SlotKey[]) : [])
      .filter(isInRange);
    await prisma.response.update({
      where: { id: r.id },
      data: { availableSlots: avail, unavailableSlots: unavail },
    });
  }
}
