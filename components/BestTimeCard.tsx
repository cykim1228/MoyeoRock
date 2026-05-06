import * as React from 'react';
import type { SlotStat } from '@/lib/score';
import { formatDateLabel, formatHourLabel } from '@/lib/dates';
import type { Granularity } from '@/lib/types';

interface BestTimeCardProps {
  /** 순위 그룹들. 각 그룹의 모든 슬롯은 같은 점수(공동 순위). 비어있으면 빈 상태. */
  best: SlotStat[][];
  /** 'date' granularity 이벤트는 시간 라벨을 숨김 */
  granularity?: Granularity;
}

function formatSlotLabel(date: string, hour: number, isDateMode: boolean): string {
  if (isDateMode) return formatDateLabel(date);
  return `${formatDateLabel(date)} ${formatHourLabel(hour)}`;
}

/**
 * 이름 칩 안전 한계 — 50명 이내는 모두 노출. 그 이상은 "외 N명" 폴백 칩.
 */
const NAME_CHIP_LIMIT = 50;
function clampNames(names: string[]): { shown: string[]; rest: number } {
  if (names.length <= NAME_CHIP_LIMIT) return { shown: names, rest: 0 };
  return { shown: names.slice(0, NAME_CHIP_LIMIT), rest: names.length - NAME_CHIP_LIMIT };
}

interface NameChipsProps {
  names: string[];
  tone: 'available' | 'unavailable';
  label: string;
}

function NameChips({ names, tone, label }: NameChipsProps) {
  if (names.length === 0) return null;
  const { shown, rest } = clampNames(names);
  // 색상 의미 분리:
  //  - 가능: secondary(파랑) tag — 가능 vote 셀 색(주황)과 분리해 categorical 표시
  //  - 불가: surface-sunken(회색) tag — 중립적이고 약하게
  const chipBg =
    tone === 'available' ? 'var(--color-secondary-soft)' : 'var(--color-surface-sunken)';
  const chipFg =
    tone === 'available' ? 'var(--color-secondary)' : 'var(--color-fg-soft)';
  const labelClass =
    tone === 'available'
      ? 'text-xs font-semibold text-secondary'
      : 'text-xs font-semibold text-fg-soft';
  return (
    <div className="flex flex-col gap-1">
      <div className={labelClass}>{label}</div>
      <div className="flex flex-wrap gap-1">
        {shown.map((n) => (
          <span
            key={`${tone}-${n}`}
            className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold"
            style={{ background: chipBg, color: chipFg }}
          >
            {n}
          </span>
        ))}
        {rest > 0 && (
          <span
            className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold"
            style={{ background: chipBg, color: chipFg }}
          >
            외 {rest}명
          </span>
        )}
      </div>
    </div>
  );
}

// ── 카드 ─────────────────────────────────────────────────────

interface SlotCardProps {
  slot: SlotStat;
  isDateMode: boolean;
  variant: 'hero' | 'primary' | 'secondary';
}

/**
 * 슬롯 카드 — variant 별 톤이 다름.
 *  - hero: 1순위 단독일 때 큰 카드 (브랜드 강조)
 *  - primary: 공동 1순위 일 때 grid에 들어가는 중간 카드 (primary 톤 유지)
 *  - secondary: 2순위 이하 grid 카드 (중립 톤)
 */
function SlotCard({ slot, isDateMode, variant }: SlotCardProps) {
  if (variant === 'hero') {
    return (
      <article className="rounded-[28px] bg-primary-soft border-2 border-primary p-6 shadow-md flex flex-col gap-2">
        <span className="self-start inline-flex items-center gap-1 text-sm font-bold px-3 py-1 rounded-full bg-accent text-fg">
          <span aria-hidden>★</span>1순위
        </span>
        <div className="text-2xl font-bold text-primary leading-tight">
          {formatSlotLabel(slot.date, slot.hour, isDateMode)}
        </div>
        <div className="text-sm text-fg-soft">
          가능 <span className="text-secondary font-bold">{slot.available}명</span>
          {slot.unavailable > 0 && (
            <> / 불가 <span className="text-fg-soft font-bold">{slot.unavailable}명</span></>
          )}
        </div>
        {(slot.availableNames.length > 0 || slot.unavailableNames.length > 0) && (
          <div className="flex flex-col gap-3 mt-2">
            <NameChips names={slot.availableNames} tone="available" label="가능" />
            <NameChips names={slot.unavailableNames} tone="unavailable" label="불가" />
          </div>
        )}
        <div className="text-[10px] text-muted">점수 {slot.score.toFixed(1)}</div>
      </article>
    );
  }

  // primary(공동 1순위) / secondary(2위 이하) 공통 mid 카드
  const isPrimary = variant === 'primary';
  const articleClass = isPrimary
    ? 'rounded-[20px] bg-primary-soft border-2 border-primary p-4 shadow-sm flex flex-col gap-1.5'
    : 'rounded-[20px] bg-surface border border-border p-4 shadow-sm flex flex-col gap-1';

  return (
    <article className={articleClass}>
      <div className="text-lg font-bold text-fg">
        {formatSlotLabel(slot.date, slot.hour, isDateMode)}
      </div>
      <div className="text-sm text-fg-soft">
        가능 <span className="text-secondary font-bold">{slot.available}명</span>
        {slot.unavailable > 0 && (
          <> / 불가 <span className="text-fg-soft font-bold">{slot.unavailable}명</span></>
        )}
      </div>
      {(slot.availableNames.length > 0 || slot.unavailableNames.length > 0) && (
        <div className="flex flex-col gap-2 mt-1">
          <NameChips names={slot.availableNames} tone="available" label="가능" />
          <NameChips names={slot.unavailableNames} tone="unavailable" label="불가" />
        </div>
      )}
    </article>
  );
}

// ── 순위 섹션 ────────────────────────────────────────────────

interface RankSectionProps {
  rank: number; // 1, 2, 3 ...
  slots: SlotStat[]; // 같은 순위(공동) 슬롯들
  isDateMode: boolean;
  variant: 'primary' | 'secondary';
}

/**
 * 한 순위 섹션 — 그룹 내 슬롯 수가 ≥2면 "공동 N개" 라벨 표시 + grid.
 * 단 1개여도 grid 형태 유지 (1열).
 */
function RankSection({ rank, slots, isDateMode, variant }: RankSectionProps) {
  const tied = slots.length > 1;
  const headerText = tied ? `${rank}순위 공동 ${slots.length}개` : `${rank}순위`;
  const headerClass = variant === 'primary'
    ? 'self-start inline-flex items-center gap-1 text-sm font-bold px-3 py-1 rounded-full bg-accent text-fg'
    : 'self-start inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-secondary-soft text-secondary';
  const headerStar = variant === 'primary' ? <span aria-hidden>★</span> : null;

  return (
    <section className="flex flex-col gap-2">
      <span className={headerClass}>
        {headerStar}
        {headerText}
      </span>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {slots.map((s) => (
          <SlotCard
            key={s.slot}
            slot={s}
            isDateMode={isDateMode}
            variant={variant}
          />
        ))}
      </div>
    </section>
  );
}

// ── 진입 컴포넌트 ───────────────────────────────────────────

export function BestTimeCard({ best, granularity = 'hour' }: BestTimeCardProps) {
  const isDateMode = granularity === 'date';
  if (best.length === 0) {
    return (
      <div className="rounded-[20px] bg-surface-sunken border border-border p-6 text-fg-soft text-base">
        아직 추천할 만한 {isDateMode ? '날짜' : '시간'}이 없어요. 응답을 더 모아보세요.
      </div>
    );
  }

  const [firstGroup, ...restGroups] = best;
  const firstIsTied = firstGroup.length > 1;

  return (
    <div className="flex flex-col gap-4">
      {/* 1순위 — 단독이면 hero, 공동이면 grid 섹션 */}
      {firstGroup.length === 1 ? (
        <SlotCard slot={firstGroup[0]} isDateMode={isDateMode} variant="hero" />
      ) : (
        <RankSection
          rank={1}
          slots={firstGroup}
          isDateMode={isDateMode}
          variant="primary"
        />
      )}

      {/* 2순위 이하 — 항상 grid 섹션 */}
      {restGroups.map((group, i) => (
        <RankSection
          key={`rank-${i + 2}`}
          rank={i + 2}
          slots={group}
          isDateMode={isDateMode}
          variant="secondary"
        />
      ))}

      {/* 공동 1순위가 있으면 첫 그룹 점수를 한 번 노출 (hero 카드처럼 점수가 보이지 않으므로) */}
      {firstIsTied && firstGroup[0] && (
        <div className="text-[10px] text-muted -mt-2">
          공동 1순위 점수 {firstGroup[0].score.toFixed(1)}
        </div>
      )}
    </div>
  );
}

export default BestTimeCard;
