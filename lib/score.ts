import type { SlotKey } from './types';
import { activeDates, expandHours, makeSlotKey, parseSlotKey } from './dates';

export interface SlotStat {
  slot: SlotKey;
  date: string;
  hour: number;
  available: number;
  unavailable: number;
  availableNames: string[];
  unavailableNames: string[];
  score: number;
}

export interface ResponseAggInput {
  name: string;
  availableSlots: SlotKey[];
  unavailableSlots: SlotKey[];
}

// 모든 활성 슬롯에 대한 집계 결과 (응답 0이어도 슬롯은 모두 채움)
export function aggregateSlots(opts: {
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  timeStart: number;
  timeEnd: number;
  responses: ResponseAggInput[];
}): SlotStat[] {
  const dates = activeDates(opts.dateStart, opts.dateEnd, opts.excludedDates);
  const hours = expandHours(opts.timeStart, opts.timeEnd);

  const stats = new Map<SlotKey, SlotStat>();
  for (const d of dates) {
    for (const h of hours) {
      const key = makeSlotKey(d, h);
      stats.set(key, {
        slot: key,
        date: d,
        hour: h,
        available: 0,
        unavailable: 0,
        availableNames: [],
        unavailableNames: [],
        score: 0,
      });
    }
  }

  for (const r of opts.responses) {
    for (const s of r.availableSlots) {
      const stat = stats.get(s);
      if (!stat) continue;
      stat.available += 1;
      stat.availableNames.push(r.name);
    }
    for (const s of r.unavailableSlots) {
      const stat = stats.get(s);
      if (!stat) continue;
      stat.unavailable += 1;
      stat.unavailableNames.push(r.name);
    }
  }

  for (const stat of stats.values()) {
    stat.score = stat.available - 1.5 * stat.unavailable;
  }

  return Array.from(stats.values());
}

// 점수 순 추천 (메인 1 + 차순위 2)
// - 점수 ≤ 0 또는 가능 0명 제외
// - 동점이면 더 이른 슬롯 (date asc, hour asc)
export function pickBestSlots(stats: SlotStat[], topN = 3): SlotStat[] {
  const filtered = stats
    .filter((s) => s.score > 0 && s.available > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return a.hour - b.hour;
    });
  return filtered.slice(0, topN);
}

// 히트맵 색상 단계 결정 (heat-1 ~ heat-5)
// ratio = countAvailable / max(countAvailable across slots)
export function heatStep(available: number, maxAvailable: number): 0 | 1 | 2 | 3 | 4 | 5 {
  if (available <= 0 || maxAvailable <= 0) return 0;
  const r = available / maxAvailable;
  if (r <= 0.2) return 1;
  if (r <= 0.4) return 2;
  if (r <= 0.6) return 3;
  if (r <= 0.8) return 4;
  return 5;
}

// 사용처 편의: 모든 슬롯 중 가능 인원 최대치
export function maxAvailable(stats: SlotStat[]): number {
  let m = 0;
  for (const s of stats) if (s.available > m) m = s.available;
  return m;
}

export function compareSlot(a: { date: string; hour: number }, b: { date: string; hour: number }): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  return a.hour - b.hour;
}

export function compareSlotKey(a: SlotKey, b: SlotKey): number {
  const pa = parseSlotKey(a);
  const pb = parseSlotKey(b);
  if (!pa || !pb) return 0;
  return compareSlot(pa, pb);
}
