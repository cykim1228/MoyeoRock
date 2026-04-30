// /new multi-step 임시 캐시 헬퍼.
// 비밀번호는 절대 저장하지 않는다.

import type { SlugMode } from './Step4Link';
import type { Granularity } from '@/lib/types';

export const DRAFT_KEY = 'moyeolock:new:draft';
export const DRAFT_MAX_AGE_MS = 86_400_000; // 24h
export const DRAFT_RESUME_WINDOW_MS = 300_000; // 5m

export interface DraftPayload {
  name: string;
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  granularity?: Granularity;   // 레거시 캐시(없음) → hour 폴백
  timeStart: number;
  timeEnd: number;
  slugMode: SlugMode;
  slug: string;
}

export interface DraftEnvelope {
  payload: DraftPayload;
  savedAt: number;
  lastStep: number;
}

export function safeReadDraft(): DraftEnvelope | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DraftEnvelope>;
    if (
      !parsed ||
      typeof parsed.savedAt !== 'number' ||
      typeof parsed.lastStep !== 'number' ||
      !parsed.payload
    ) {
      return null;
    }
    if (Date.now() - parsed.savedAt > DRAFT_MAX_AGE_MS) {
      // 24h 초과 → 폐기
      try {
        window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
      return null;
    }
    return parsed as DraftEnvelope;
  } catch {
    return null;
  }
}

export function safeWriteDraft(env: DraftEnvelope): boolean {
  try {
    if (typeof window === 'undefined') return false;
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(env));
    return true;
  } catch {
    return false;
  }
}

export function safeClearDraft(): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}

export function isStorageAvailable(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const k = '__moyeolock_probe__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}
