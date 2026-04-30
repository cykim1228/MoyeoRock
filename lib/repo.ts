/**
 * 모여락 DB 접근 계층 — API Routes에서만 import.
 * 모든 쿼리는 prepared statement.
 */
import 'server-only';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import { getPool, parseJsonColumn } from './db';
import type { EventRow, ResponseRow, SlotKey } from './types';

interface EventDbRow extends RowDataPacket {
  slug: string;
  name: string;
  date_start: string;
  date_end: string;
  excluded_dates: unknown;
  time_start: number;
  time_end: number;
  access_password_hash: string | null;
  admin_password_hash: string;
  // DATETIME(3) + dateStrings:true → 'YYYY-MM-DD HH:MM:SS.fff' 문자열
  created_at: string;
  updated_at: string;
}

interface ResponseDbRow extends RowDataPacket {
  id: number;
  event_slug: string;
  name: string;
  email: string;
  available_slots: unknown;
  unavailable_slots: unknown;
  submitted_at: string;
  updated_at: string;
}

function toEventRow(r: EventDbRow): EventRow {
  return {
    slug: r.slug,
    name: r.name,
    date_start: r.date_start,
    date_end: r.date_end,
    excluded_dates: parseJsonColumn<string[]>(r.excluded_dates, []),
    time_start: Number(r.time_start),
    time_end: Number(r.time_end),
    access_password_hash: r.access_password_hash ?? null,
    admin_password_hash: r.admin_password_hash,
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  };
}

function toResponseRow(r: ResponseDbRow): ResponseRow {
  return {
    id: Number(r.id),
    event_slug: r.event_slug,
    name: r.name,
    email: r.email,
    available_slots: parseJsonColumn<SlotKey[]>(r.available_slots, []),
    unavailable_slots: parseJsonColumn<SlotKey[]>(r.unavailable_slots, []),
    submitted_at: String(r.submitted_at),
    updated_at: String(r.updated_at),
  };
}

export async function findEvent(slug: string): Promise<EventRow | null> {
  const pool = getPool();
  const [rows] = await pool.execute<EventDbRow[]>(
    'SELECT * FROM events WHERE slug = ? LIMIT 1',
    [slug],
  );
  if (rows.length === 0) return null;
  return toEventRow(rows[0]);
}

export async function listResponses(slug: string): Promise<ResponseRow[]> {
  const pool = getPool();
  const [rows] = await pool.execute<ResponseDbRow[]>(
    'SELECT * FROM responses WHERE event_slug = ? ORDER BY updated_at DESC',
    [slug],
  );
  return rows.map(toResponseRow);
}

export interface InsertEventArgs {
  slug: string;
  name: string;
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  timeStart: number;
  timeEnd: number;
  accessPasswordHash: string | null;
  adminPasswordHash: string;
}

/** ER_DUP_ENTRY일 경우 'SLUG_TAKEN' 식별자 throw */
export async function insertEvent(args: InsertEventArgs): Promise<void> {
  const pool = getPool();
  try {
    await pool.execute<ResultSetHeader>(
      `INSERT INTO events
        (slug, name, date_start, date_end, excluded_dates, time_start, time_end,
         access_password_hash, admin_password_hash, created_at, updated_at)
       VALUES (?, ?, ?, ?, CAST(? AS JSON), ?, ?, ?, ?, NOW(3), NOW(3))`,
      [
        args.slug,
        args.name,
        args.dateStart,
        args.dateEnd,
        JSON.stringify(args.excludedDates),
        args.timeStart,
        args.timeEnd,
        args.accessPasswordHash,
        args.adminPasswordHash,
      ],
    );
  } catch (err: unknown) {
    if (isDupEntry(err)) {
      throw new Error('SLUG_TAKEN');
    }
    throw err;
  }
}

function isDupEntry(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const code = (err as { code?: string }).code;
  const errno = (err as { errno?: number }).errno;
  return code === 'ER_DUP_ENTRY' || errno === 1062;
}

export async function deleteEvent(slug: string): Promise<boolean> {
  const pool = getPool();
  const [res] = await pool.execute<ResultSetHeader>(
    'DELETE FROM events WHERE slug = ?',
    [slug],
  );
  return res.affectedRows > 0;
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

type SqlParam = string | number | null;

export async function updateEvent(args: UpdateEventArgs): Promise<void> {
  const pool = getPool();
  const sets: string[] = [];
  const params: SqlParam[] = [];

  if (args.name !== undefined) { sets.push('name = ?'); params.push(args.name); }
  if (args.dateStart !== undefined) { sets.push('date_start = ?'); params.push(args.dateStart); }
  if (args.dateEnd !== undefined) { sets.push('date_end = ?'); params.push(args.dateEnd); }
  if (args.excludedDates !== undefined) {
    sets.push('excluded_dates = CAST(? AS JSON)');
    params.push(JSON.stringify(args.excludedDates));
  }
  if (args.timeStart !== undefined) { sets.push('time_start = ?'); params.push(args.timeStart); }
  if (args.timeEnd !== undefined) { sets.push('time_end = ?'); params.push(args.timeEnd); }
  if (args.accessPasswordHash !== undefined) {
    sets.push('access_password_hash = ?');
    params.push(args.accessPasswordHash);
  }
  // updated_at은 항상 NOW(3)로 자동 갱신
  sets.push('updated_at = NOW(3)');

  params.push(args.slug);

  await pool.execute(
    `UPDATE events SET ${sets.join(', ')} WHERE slug = ?`,
    params,
  );
}

export interface UpsertResponseArgs {
  slug: string;
  name: string;
  email: string; // 이미 정규화된 값
  availableSlots: SlotKey[];
  unavailableSlots: SlotKey[];
}

export async function upsertResponse(args: UpsertResponseArgs): Promise<void> {
  const pool = getPool();
  // INSERT 시 submitted_at/updated_at 모두 NOW(3) — 동일 statement 안에서 같은 값으로 평가됨.
  // 재제출(UPDATE) 시에는 submitted_at은 보존하고 updated_at만 NOW(3)로 갱신.
  await pool.execute(
    `INSERT INTO responses
       (event_slug, name, email, available_slots, unavailable_slots, submitted_at, updated_at)
     VALUES (?, ?, ?, CAST(? AS JSON), CAST(? AS JSON), NOW(3), NOW(3))
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       available_slots = VALUES(available_slots),
       unavailable_slots = VALUES(unavailable_slots),
       updated_at = NOW(3)`,
    [
      args.slug,
      args.name,
      args.email,
      JSON.stringify(args.availableSlots),
      JSON.stringify(args.unavailableSlots),
    ],
  );
}

/** 메타 변경 시 응답들의 슬롯을 새 범위에 맞춰 트리밍 */
export async function trimResponsesToRange(
  slug: string,
  isInRange: (slot: SlotKey) => boolean,
): Promise<void> {
  const pool = getPool();
  const [rows] = await pool.execute<ResponseDbRow[]>(
    'SELECT id, available_slots, unavailable_slots FROM responses WHERE event_slug = ?',
    [slug],
  );
  for (const r of rows) {
    const avail = parseJsonColumn<SlotKey[]>(r.available_slots, []).filter(isInRange);
    const unavail = parseJsonColumn<SlotKey[]>(r.unavailable_slots, []).filter(isInRange);
    await pool.execute(
      'UPDATE responses SET available_slots = CAST(? AS JSON), unavailable_slots = CAST(? AS JSON) WHERE id = ?',
      [JSON.stringify(avail), JSON.stringify(unavail), r.id],
    );
  }
}
