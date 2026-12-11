'use client';
import * as React from 'react';
import {
  activeDates,
  expandHours,
  formatDateLabel,
  formatHourLabel,
  makeSlotKey,
  parseSlotKey,
} from '@/lib/dates';
import { aggregateSlots, type SlotStat } from '@/lib/score';
import type { Granularity, ResponseMode, ResponsePublic, SlotKey } from '@/lib/types';
import { CellTooltip, type CellTooltipData } from './CellTooltip';
import { HorizontalScrollOverlay } from './HorizontalScrollOverlay';
import { CalendarGrid } from './CalendarGrid';

interface HeatmapProps {
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  timeStart: number;
  timeEnd: number;
  /** 'hour' (기본): 시간 컬럼 그대로. 'date': 시간 라벨 숨김 + 각 날짜 단일 큰 셀 */
  granularity?: Granularity;
  responses: ResponsePublic[];
  /** 본인 응답이면 강조 */
  myEmailMasked?: string;
  /** 특정 참여자(emailMasked) 강조 */
  highlightedEmail?: string | null;
  /** 드래그 중에는 tooltip 비표시 (외부에서 주입 가능) */
  isDragging?: boolean;
}

/**
 * Heatmap 셀 색상 — 0 + 5단계 양자화.
 * 색상 의미 분리:
 *   - primary(#FF7A66, 주황) → "가능 vote" 전용
 *   - secondary(#5B5FCF, 보라) → "참여자 강조" 전용
 *
 * N = 응답 총 인원, c = 셀의 가능 인원, r = c/N
 *   c == 0 → heat-empty (`#EBE8E1`)
 *   0 < r ≤ 0.2 → 단계 1, alpha 0.25
 *   0.2 < r ≤ 0.4 → 단계 2, alpha 0.45
 *   0.4 < r ≤ 0.6 → 단계 3, alpha 0.65
 *   0.6 < r ≤ 0.8 → 단계 4, alpha 0.85
 *   0.8 < r ≤ 1.0 → 단계 5, alpha 1.00 (포화)
 *
 * 강조 모드(highlightTint=true)는 lib/score 가 (1, 1, true)로 호출하므로
 * 항상 단계 5 = 1.0 알파.
 */
function heatBackground(
  countAvail: number,
  totalN: number,
  highlightTint: boolean = false,
): string {
  if (countAvail <= 0 || totalN <= 0) return 'var(--color-heat-empty)';
  const r = Math.max(0, Math.min(1, countAvail / totalN));
  let alpha: number;
  if (r <= 0.2) alpha = 0.25;
  else if (r <= 0.4) alpha = 0.45;
  else if (r <= 0.6) alpha = 0.65;
  else if (r <= 0.8) alpha = 0.85;
  else alpha = 1.0;
  // 강조 모드: highlight-base (보라). 비강조: heat-base (코랄). 테마마다 토큰 값이 다르다.
  const base = highlightTint ? 'var(--color-highlight-base)' : 'var(--color-heat-base)';
  return `color-mix(in oklch, ${base} ${Math.round(alpha * 100)}%, var(--color-heat-floor))`;
}

/**
 * 단계 1(가장 옅은) 셀에 얇은 inset border를 줘서 0단계(heat-empty 베이지)와
 * 시각적으로 구분되게 한다. 라벨이 없는 강조 OFF 시 안전장치.
 * r > 0 이고 r ≤ 0.2 인 경우만 true.
 */
function isHeatStep1(countAvail: number, totalN: number): boolean {
  if (countAvail <= 0 || totalN <= 0) return false;
  const r = countAvail / totalN;
  return r > 0 && r <= 0.2;
}

export function Heatmap({
  dateStart,
  dateEnd,
  excludedDates,
  timeStart,
  timeEnd,
  granularity = 'hour',
  responses,
  myEmailMasked,
  highlightedEmail,
  isDragging = false,
}: HeatmapProps) {
  const dates = React.useMemo(
    () => activeDates(dateStart, dateEnd, excludedDates),
    [dateStart, dateEnd, excludedDates],
  );
  const isDateMode = granularity === 'date';
  const hours = React.useMemo(
    () => (isDateMode ? [0] : expandHours(timeStart, timeEnd)),
    [isDateMode, timeStart, timeEnd],
  );

  const stats = React.useMemo<SlotStat[]>(
    () =>
      aggregateSlots({
        dateStart,
        dateEnd,
        excludedDates,
        timeStart,
        timeEnd,
        responses: responses.map((r) => ({
          name: r.name,
          mode: r.mode,
          availableSlots: r.availableSlots,
          unavailableSlots: r.unavailableSlots,
        })),
      }),
    [dateStart, dateEnd, excludedDates, timeStart, timeEnd, responses],
  );

  const totalN = responses.length;

  const statBySlot = React.useMemo(() => {
    const m = new Map<SlotKey, SlotStat>();
    for (const s of stats) m.set(s.slot, s);
    return m;
  }, [stats]);

  const myResp = myEmailMasked
    ? responses.find((r) => r.emailMasked === myEmailMasked)
    : undefined;
  const myAvail = React.useMemo(
    () => new Set(myResp?.availableSlots ?? []),
    [myResp],
  );
  const myUnavail = React.useMemo(
    () => new Set(myResp?.unavailableSlots ?? []),
    [myResp],
  );

  const highlight = highlightedEmail
    ? responses.find((r) => r.emailMasked === highlightedEmail)
    : undefined;

  // 강조 대상자의 effective 가능/불가 셀을 모드별로 보정해서 계산.
  //  - mode === 'available'  : availableSlots → 색칠, unavailableSlots → 빗금 (보통 빈 배열)
  //  - mode === 'unavailable': (active 슬롯 − unavailableSlots) → 색칠 (자동 가능),
  //                            unavailableSlots → 빗금
  // 이 보정은 lib/score.ts:aggregateSlots 의 mode='unavailable' 분기와 동일 의미.
  const activeSlotKeys = React.useMemo<SlotKey[]>(() => {
    const keys: SlotKey[] = [];
    for (const d of dates) for (const h of hours) keys.push(makeSlotKey(d, h));
    return keys;
  }, [dates, hours]);

  const highlightMode: ResponseMode | undefined = highlight?.mode;
  // 강조 대상자의 effective 가능/불가를 모드별로 대칭 보정.
  const hAvail = React.useMemo(() => {
    if (!highlight) return new Set<SlotKey>();
    if (highlightMode === 'unavailable') {
      const unavailSet = new Set(highlight.unavailableSlots);
      const out = new Set<SlotKey>();
      for (const s of activeSlotKeys) if (!unavailSet.has(s)) out.add(s);
      return out;
    }
    return new Set(highlight.availableSlots);
  }, [highlight, highlightMode, activeSlotKeys]);
  const hUnavail = React.useMemo(() => {
    if (!highlight) return new Set<SlotKey>();
    if (highlightMode === 'available') {
      const availSet = new Set(highlight.availableSlots);
      const out = new Set<SlotKey>();
      for (const s of activeSlotKeys) if (!availSet.has(s)) out.add(s);
      return out;
    }
    return new Set(highlight.unavailableSlots);
  }, [highlight, highlightMode, activeSlotKeys]);

  // 툴팁 anchor 셀 + 슬롯
  const [tipSlot, setTipSlot] = React.useState<SlotKey | null>(null);
  const [tipAnchor, setTipAnchor] = React.useState<HTMLElement | null>(null);
  const hoverTimerRef = React.useRef<number | null>(null);

  // 드래그 시작 시 툴팁 닫음
  React.useEffect(() => {
    if (isDragging) {
      setTipSlot(null);
      setTipAnchor(null);
      if (hoverTimerRef.current) {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
    }
  }, [isDragging]);

  const openTip = React.useCallback(
    (slot: SlotKey, el: HTMLElement) => {
      if (isDragging) return;
      setTipSlot(slot);
      setTipAnchor(el);
    },
    [isDragging],
  );

  const closeTip = React.useCallback(() => {
    setTipSlot(null);
    setTipAnchor(null);
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }, []);

  const onCellMouseEnter = (slot: SlotKey, el: HTMLElement) => {
    if (isDragging) return;
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      openTip(slot, el);
    }, 200);
  };
  const onCellMouseLeave = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    closeTip();
  };
  const onCellClick = (slot: SlotKey, el: HTMLElement) => {
    setTipSlot((cur) => {
      if (cur === slot) {
        setTipAnchor(null);
        return null;
      }
      setTipAnchor(el);
      return slot;
    });
  };

  // 툴팁 데이터 구성
  const tipData: CellTooltipData | null = React.useMemo(() => {
    if (!tipSlot) return null;
    const stat = statBySlot.get(tipSlot);
    const parsed = parseSlotKey(tipSlot);
    if (!parsed) return null;
    return {
      date: parsed.date,
      hour: parsed.hour,
      dateOnly: isDateMode,
      availableNames: stat?.availableNames ?? [],
      unavailableNames: stat?.unavailableNames ?? [],
    };
  }, [tipSlot, statBySlot, isDateMode]);

  // 가로 스크롤 컨테이너 ref — 좌우 이동 버튼/edge fade 용 (hour 모드 전용)
  const scrollRef = React.useRef<HTMLDivElement | null>(null);

  // ── date 모드: 캘린더 그리드 ──
  if (isDateMode) {
    return (
      <div className="relative">
        <CalendarGrid
          dateStart={dateStart}
          dateEnd={dateEnd}
          excludedDates={excludedDates}
          ariaLabel="참여 현황"
          renderActiveCell={({ date, slotKey }) => {
            const stat = statBySlot.get(slotKey);
            const c = stat?.available ?? 0;
            const hasUnavail = (stat?.unavailable ?? 0) >= 1;
            const isMine = myAvail.has(slotKey) || myUnavail.has(slotKey);
            const isHighlightedAvail = hAvail.has(slotKey);
            const isHighlightedUnavail = hUnavail.has(slotKey);
            const isHighlightActive = !!highlight;

            // 외곽선 (강조/본인)
            const borderClass = isHighlightActive
              ? isHighlightedAvail || isHighlightedUnavail
                ? 'outline outline-[3px] outline-secondary -outline-offset-[3px]'
                : ''
              : isMine
                ? 'outline outline-[3px] outline-primary -outline-offset-[3px]'
                : '';

            // 배경
            const bg = isHighlightActive
              ? isHighlightedAvail
                ? heatBackground(1, 1, true)
                : 'var(--color-heat-empty)'
              : heatBackground(c, totalN, false);

            // 단계 1 셀에 얇은 inset border (강조 OFF일 때만)
            const showStep1Outline = !isHighlightActive && isHeatStep1(c, totalN);

            const tooltipId = tipSlot === slotKey ? 'cell-tooltip' : undefined;

            const ariaLabel = `${formatDateLabel(date)} 가능 ${c}명`;

            // overlay: 빗금 + 단계 1 inset border + 인원 수 카운터
            const overlay = (
              <>
                {showStep1Outline && (
                  <span
                    aria-hidden
                    className="absolute inset-0"
                    style={{
                      borderRadius: 6,
                      boxShadow: 'inset 0 0 0 1px var(--color-primary-soft)',
                      pointerEvents: 'none',
                    }}
                  />
                )}
                {!isHighlightActive && hasUnavail && (
                  <span
                    aria-hidden
                    className="absolute inset-0 pattern-unavailable"
                    style={{ borderRadius: 6, pointerEvents: 'none' }}
                  />
                )}
                {isHighlightedUnavail && (
                  <span
                    aria-hidden
                    className="absolute inset-0 pattern-highlight-unavailable"
                    style={{ borderRadius: 6, pointerEvents: 'none' }}
                  />
                )}
                {!isHighlightActive && c > 0 && (
                  <span
                    aria-hidden
                    className="absolute font-mono"
                    style={{
                      bottom: 2,
                      left: 4,
                      fontSize: 10,
                      lineHeight: '12px',
                      color: 'var(--color-heat-text)',
                      background: 'color-mix(in srgb, var(--color-surface) 85%, transparent)',
                      padding: '0 4px',
                      borderRadius: 8,
                      pointerEvents: 'none',
                      zIndex: 2,
                    }}
                  >
                    {c}
                  </span>
                )}
              </>
            );

            return {
              inlineBg: bg,
              extraClass: borderClass,
              // 진한 칸(가능 60% 넘게, 또는 강조된 칸)의 날짜 숫자는 테마에 맞춰 또렷한 색으로
              dayNumberClass:
                (isHighlightActive ? isHighlightedAvail : totalN > 0 && c / totalN > 0.6)
                  ? 'text-[color:var(--color-heat-text-strong)]'
                  : 'text-fg',
              ariaLabel,
              ariaDescribedBy: tooltipId,
              overlay,
              onClick: (el) => onCellClick(slotKey, el),
              onMouseEnter: (el) => onCellMouseEnter(slotKey, el),
              onMouseLeave: onCellMouseLeave,
              onFocus: (el) => openTip(slotKey, el),
              onBlur: closeTip,
            };
          }}
        />
        <CellTooltip
          id="cell-tooltip"
          open={!!tipData && !isDragging}
          data={tipData}
          anchor={tipAnchor}
          onClose={closeTip}
        />
      </div>
    );
  }

  // ── hour 모드: 기존 가로 스크롤 그리드 (변경 금지) ──
  const cellSize = 48;
  const timeColW = 56;
  const headerH = 40;

  return (
    <div className="relative">
      <div
        ref={scrollRef}
        className="timegrid-scroll rounded-lg border border-border bg-bg"
      >
        <div
          className="relative"
          style={{
            display: 'grid',
            gridTemplateColumns: `${timeColW}px repeat(${dates.length}, ${cellSize}px)`,
            gap: 2,
            padding: 2,
          }}
        >
          <div
            className="bg-surface border-b border-border"
            style={{
              height: headerH,
              position: 'sticky',
              left: 0,
              top: 0,
              zIndex: 3,
            }}
          />
          {dates.map((d) => (
            <div
              key={`hh-${d}`}
              className="bg-surface border-b border-border flex items-center justify-center text-xs font-semibold text-fg text-center"
              style={{ height: headerH, position: 'sticky', top: 0, zIndex: 2 }}
            >
              {formatDateLabel(d)}
            </div>
          ))}

          {hours.map((h) => (
            <React.Fragment key={`hr-${h}`}>
              <div
                className="bg-surface text-xs font-mono text-fg-soft flex items-center justify-end pr-2 border-r border-border"
                style={{ height: cellSize, position: 'sticky', left: 0, zIndex: 1 }}
              >
                {formatHourLabel(h)}
              </div>

              {dates.map((d) => {
                const slot = makeSlotKey(d, h);
                const stat = statBySlot.get(slot);
                if (!stat) {
                  return (
                    <div
                      key={slot}
                      style={{
                        height: cellSize,
                        width: cellSize,
                        background: 'var(--color-surface)',
                      }}
                    />
                  );
                }
                const c = stat.available;
                const hasUnavail = stat.unavailable >= 1;
                const isMine = myAvail.has(slot) || myUnavail.has(slot);
                const isHighlightedAvail = hAvail.has(slot);
                const isHighlightedUnavail = hUnavail.has(slot);
                const isHighlightActive = !!highlight;

                const borderClass = isHighlightActive
                  ? isHighlightedAvail || isHighlightedUnavail
                    ? 'outline outline-[3px] outline-secondary -outline-offset-[3px]'
                    : ''
                  : isMine
                    ? 'outline outline-[3px] outline-primary -outline-offset-[3px]'
                    : '';

                const bg = isHighlightActive
                  ? isHighlightedAvail
                    ? heatBackground(1, 1, true)
                    : 'var(--color-heat-empty)'
                  : heatBackground(c, totalN, false);

                // 단계 1 셀에 얇은 inset border (강조 OFF일 때만)
                const showStep1Outline = !isHighlightActive && isHeatStep1(c, totalN);

                const tooltipId = tipSlot === slot ? 'cell-tooltip' : undefined;

                return (
                  <button
                    key={slot}
                    type="button"
                    aria-label={`${formatDateLabel(d)} ${formatHourLabel(h)} 가능 ${c}명`}
                    aria-describedby={tooltipId}
                    onClick={(e) => onCellClick(slot, e.currentTarget)}
                    onMouseEnter={(e) => onCellMouseEnter(slot, e.currentTarget)}
                    onMouseLeave={onCellMouseLeave}
                    onFocus={(e) => openTip(slot, e.currentTarget)}
                    onBlur={closeTip}
                    className={[
                      'rounded-[4px] relative transition-colors duration-150',
                      borderClass,
                    ].join(' ')}
                    style={{
                      height: cellSize,
                      width: cellSize,
                      background: bg,
                    }}
                  >
                    {showStep1Outline && (
                      <span
                        aria-hidden
                        className="absolute inset-0 rounded-[4px]"
                        style={{
                          boxShadow: 'inset 0 0 0 1px var(--color-primary-soft)',
                          pointerEvents: 'none',
                        }}
                      />
                    )}
                    {!isHighlightActive && hasUnavail && (
                      <span
                        aria-hidden
                        className="absolute inset-0 rounded-[4px] pattern-unavailable"
                      />
                    )}
                    {isHighlightedUnavail && (
                      <span
                        aria-hidden
                        className="absolute inset-0 rounded-[4px] pattern-highlight-unavailable"
                      />
                    )}
                    {!isHighlightActive && c > 0 && (
                      <span
                        aria-hidden
                        className="absolute font-mono"
                        style={{
                          top: 2,
                          right: 4,
                          fontSize: 10,
                          lineHeight: '12px',
                          color: 'var(--color-heat-text)',
                          background: 'color-mix(in srgb, var(--color-surface) 85%, transparent)',
                          padding: '0 3px',
                          borderRadius: 6,
                          pointerEvents: 'none',
                        }}
                      >
                        {c}
                      </span>
                    )}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* 좌/우 이동 버튼 + edge fade (sibling — 부모는 relative) */}
      <HorizontalScrollOverlay scrollRef={scrollRef} />

      <CellTooltip
        id="cell-tooltip"
        open={!!tipData && !isDragging}
        data={tipData}
        anchor={tipAnchor}
        onClose={closeTip}
      />
    </div>
  );
}

export default Heatmap;
