import type { SlotKey } from './types';
import { DATE_REGEX, SLOT_REGEX } from './validation';

// YYYY-MM-DD 두 개 사이의 모든 날짜를 펼쳐서 배열로
export function expandDateRange(start: string, end: string): string[] {
  if (!DATE_REGEX.test(start) || !DATE_REGEX.test(end)) return [];
  const out: string[] = [];
  const s = new Date(start + 'T00:00:00Z');
  const e = new Date(end + 'T00:00:00Z');
  if (s.getTime() > e.getTime()) return [];
  for (let d = new Date(s); d.getTime() <= e.getTime(); d.setUTCDate(d.getUTCDate() + 1)) {
    out.push(formatDate(d));
  }
  return out;
}

export function formatDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// 이벤트의 날짜 범위 + 제외 날짜를 적용한 실제 활성 날짜 목록
export function activeDates(
  dateStart: string,
  dateEnd: string,
  excludedDates: string[],
): string[] {
  const all = expandDateRange(dateStart, dateEnd);
  const ex = new Set(excludedDates);
  return all.filter((d) => !ex.has(d));
}

// 슬롯 키 생성: "YYYY-MM-DD@HH"
export function makeSlotKey(date: string, hour: number): SlotKey {
  return `${date}@${String(hour).padStart(2, '0')}`;
}

export function parseSlotKey(slot: SlotKey): { date: string; hour: number } | null {
  if (!SLOT_REGEX.test(slot)) return null;
  const [date, hh] = slot.split('@');
  return { date, hour: Number(hh) };
}

// 이벤트 메타에 맞춰 범위 밖 슬롯을 제거 (메타 변경 시 자동 트리밍에 사용)
export function trimSlotsToRange(
  slots: SlotKey[],
  opts: {
    dateStart: string;
    dateEnd: string;
    excludedDates: string[];
    timeStart: number;
    timeEnd: number; // exclusive
  },
): SlotKey[] {
  const validDates = new Set(
    activeDates(opts.dateStart, opts.dateEnd, opts.excludedDates),
  );
  const out: SlotKey[] = [];
  for (const s of slots) {
    const parsed = parseSlotKey(s);
    if (!parsed) continue;
    if (!validDates.has(parsed.date)) continue;
    if (parsed.hour < opts.timeStart || parsed.hour >= opts.timeEnd) continue;
    out.push(s);
  }
  return out;
}

// 시간 범위(0~24, exclusive end)를 시간 라벨 배열로
export function expandHours(timeStart: number, timeEnd: number): number[] {
  const out: number[] = [];
  for (let h = timeStart; h < timeEnd; h++) out.push(h);
  return out;
}

// 사람이 읽기 쉬운 날짜 라벨: "M월 D일 (요일)"
const DOW_KO = ['일', '월', '화', '수', '목', '금', '토'];
export function formatDateLabel(date: string): string {
  const d = new Date(date + 'T00:00:00Z');
  if (isNaN(d.getTime())) return date;
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const dow = DOW_KO[d.getUTCDay()];
  return `${m}월 ${day}일 (${dow})`;
}

export function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

// "2026-05-10 ~ 05-12" — 같은 년/월이면 우측은 축약
export function formatDateRange(start: string, end: string): string {
  if (!DATE_REGEX.test(start) || !DATE_REGEX.test(end)) return `${start} ~ ${end}`;
  if (start === end) return start;
  const [sy, sm] = start.split('-');
  const [ey, em, ed] = end.split('-');
  if (sy === ey && sm === em) {
    // 같은 년/월: 우측은 MM-DD만
    return `${start} ~ ${em}-${ed}`;
  }
  if (sy === ey) {
    // 같은 년/다른 월: 우측은 MM-DD
    return `${start} ~ ${em}-${ed}`;
  }
  return `${start} ~ ${end}`;
}

// 상대 시간 ("3분 전" 등)
export function formatRelativeTime(ms: number, now: number = Date.now()): string {
  const diff = Math.max(0, now - ms);
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return '방금 전';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}분 전`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}시간 전`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}일 전`;
  // 1주일 이상이면 날짜
  const d = new Date(ms);
  const m = d.getMonth() + 1;
  const dd = d.getDate();
  return `${m}월 ${dd}일`;
}
