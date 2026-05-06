import type { ResponseMode, SlotKey } from './types';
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
  mode: ResponseMode;
  availableSlots: SlotKey[];
  unavailableSlots: SlotKey[];
}

// 모든 활성 슬롯에 대한 집계 결과 (응답 0이어도 슬롯은 모두 채움)
//
// 모드별 집계 의미 (두 모드 완전 대칭):
//  - mode === 'available'   : availableSlots에 명시한 셀만 +1 가능.
//                              그리고 (active 슬롯 − availableSlots) 전부에 +1 불가 자동 보완.
//                              사용자 멘탈 모델: "가능한 시간만 표시했으면 나머지는 안 되는 시간"
//  - mode === 'unavailable' : unavailableSlots에 명시한 셀만 +1 불가.
//                              그리고 (active 슬롯 − unavailableSlots) 전부에 +1 가능 자동 보완.
//                              사용자 멘탈 모델: "안 되는 시간만 표시했으면 나머지는 가능"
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
  // active 슬롯 키 목록 — 두 모드 자동 보완에서 재사용 (양쪽 대칭)
  const activeSlotKeys: SlotKey[] = [];
  for (const d of dates) {
    for (const h of hours) {
      const key = makeSlotKey(d, h);
      activeSlotKeys.push(key);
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
    if (r.mode === 'unavailable') {
      // 1) 명시한 불가 셀: +1 unavailable
      const unavailSet = new Set(r.unavailableSlots);
      for (const s of r.unavailableSlots) {
        const stat = stats.get(s);
        if (!stat) continue;
        stat.unavailable += 1;
        stat.unavailableNames.push(r.name);
      }
      // 2) 자동 가능 보완: active 슬롯 - 불가 셀 = 가능 셀
      for (const s of activeSlotKeys) {
        if (unavailSet.has(s)) continue;
        const stat = stats.get(s);
        if (!stat) continue;
        stat.available += 1;
        stat.availableNames.push(r.name);
      }
    } else {
      // 'available' 모드 (기본): availableSlots에 명시한 셀만 +1 가능.
      // 1) 명시한 가능 셀: +1 available
      const availSet = new Set(r.availableSlots);
      for (const s of r.availableSlots) {
        const stat = stats.get(s);
        if (!stat) continue;
        stat.available += 1;
        stat.availableNames.push(r.name);
      }
      // 2) 자동 불가 보완: active 슬롯 - 가능 셀 = 불가 셀 (모드 대칭)
      for (const s of activeSlotKeys) {
        if (availSet.has(s)) continue;
        const stat = stats.get(s);
        if (!stat) continue;
        stat.unavailable += 1;
        stat.unavailableNames.push(r.name);
      }
      // unavailableSlots는 'available' 모드에서 빈 배열로 들어오는 것이 정책.
      // 자동 불가 보완으로 이미 모든 비-가능 셀을 카운트했으므로 추가 처리 불필요.
    }
  }

  for (const stat of stats.values()) {
    stat.score = stat.available - 1.5 * stat.unavailable;
  }

  return Array.from(stats.values());
}

// 점수 순 추천을 동점 묶음으로 그룹핑.
//
// 규칙:
//  - 가능 0명 슬롯만 제외 (점수 음수여도 후보 — "가장 많은 인원이 가능한 날" 보장)
//  - 정렬: 점수 desc → 가능 인원 desc → date asc → hour asc (그룹 내 표시 순서)
//  - 같은 점수 = 같은 순위 (공동 1순위, 공동 2순위 ...)
//  - 누적 슬롯 수가 minTotal(기본 3)에 도달할 때까지 그룹을 차례로 포함 →
//    그룹은 통째로 포함하므로 1순위가 5개면 1순위만 5개를 모두 노출하고 끝.
//
// 반환: SlotStat[][] (각 원소가 한 순위 그룹). best.length === 0 이면 추천 없음.
export function pickBestSlots(stats: SlotStat[], minTotal = 3): SlotStat[][] {
  const sorted = stats
    .filter((s) => s.available > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.available !== a.available) return b.available - a.available;
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return a.hour - b.hour;
    });

  // 같은 score 끼리 묶기
  const groups: SlotStat[][] = [];
  for (const s of sorted) {
    const last = groups[groups.length - 1];
    if (last && last[0].score === s.score) {
      last.push(s);
    } else {
      groups.push([s]);
    }
  }

  // 누적 ≥ minTotal 까지만 포함 (그룹 단위로 잘라냄 — 그룹 내 부분 절단 없음)
  const out: SlotStat[][] = [];
  let total = 0;
  for (const g of groups) {
    out.push(g);
    total += g.length;
    if (total >= minTotal) break;
  }
  return out;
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
