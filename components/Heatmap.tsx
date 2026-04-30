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
 * Heatmap 셀 색상 — 연속 보간(옵션 A: alpha 보간).
 * 색상 의미 분리:
 *   - primary(#FF7A66, 주황) → "가능 vote" 전용
 *   - secondary(#5B5FCF, 보라) → "참여자 강조" 전용
 *
 * N = 응답 총 인원, c = 셀의 가능 인원, r = c/N
 *   c == 0 → heat-empty (`#F4EFE6`)
 *   c >  0 → primary(주황) 또는 secondary(보라) — alpha 보간
 */
function heatBackground(
  countAvail: number,
  totalN: number,
  highlightTint: boolean = false,
): string {
  if (countAvail <= 0 || totalN <= 0) return 'var(--color-heat-empty)';
  const r = Math.max(0, Math.min(1, countAvail / totalN));
  const alpha = 0.15 + r * 0.75;
  // 강조 모드: secondary (보라 #5B5FCF). 비강조: primary (주황 #FF7A66).
  const rgb = highlightTint ? '91, 95, 207' : '255, 122, 102';
  return `rgba(${rgb}, ${alpha.toFixed(3)})`;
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
  //  - mode === 'available'  : 명시 가능 셀 → 색칠, (active − 가능) → 빗금 (불가 의도로 시각화)
  //  - mode === 'unavailable': (active − 불가) → 색칠 (자동 가능), 명시 불가 셀 → 빗금
  // 결과적으로 강조 ON 동안에는 active 셀 전부가 색칠/빗금 둘 중 하나에 빠짐없이 들어감.
  // ※ lib/score.ts:aggregateSlots 도 두 모드 대칭 자동 보완을 수행하므로 강조 ON/OFF 모두 의미 일치.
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

  const cellSize = isDateMode ? 88 : 48;
  const timeColW = 56;
  const headerH = 40;

  // 가로 스크롤 컨테이너 ref — 좌우 이동 버튼/edge fade 용
  const scrollRef = React.useRef<HTMLDivElement | null>(null);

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
            gridTemplateColumns: isDateMode
              ? `repeat(${dates.length}, ${cellSize}px)`
              : `${timeColW}px repeat(${dates.length}, ${cellSize}px)`,
            gap: 2,
            padding: 2,
          }}
        >
          {!isDateMode && (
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
          )}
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
              {!isDateMode && (
                <div
                  className="bg-surface text-xs font-mono text-fg-soft flex items-center justify-end pr-2 border-r border-border"
                  style={{ height: cellSize, position: 'sticky', left: 0, zIndex: 1 }}
                >
                  {formatHourLabel(h)}
                </div>
              )}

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
                const isHighlightActive = !!highlight; // 누군가 강조된 상태인지

                // 강조 색 매핑:
                //  - 가능 vote 색은 primary(주황)로 유지
                //  - 참여자 강조는 secondary(보라) 전용 — 시각 충돌 분리
                //  · 강조된 참여자가 가능 표시한 셀: secondary 보라 배경
                //  · 강조된 참여자가 불가 표시한 셀: secondary 보라 외곽선 + 빗금 강조
                //  · 본인 셀은 기존대로 primary 외곽선 (자기 응답을 더 두드러지게)
                //  ※ 강조 ON 동안에는 본인 외곽선 표시도 잠시 끔 — 강조 대상자에게만 시각 집중
                const borderClass = isHighlightActive
                  ? isHighlightedAvail || isHighlightedUnavail
                    ? 'outline outline-[3px] outline-secondary -outline-offset-[3px]'
                    : ''
                  : isMine
                    ? 'outline outline-[3px] outline-primary -outline-offset-[3px]'
                    : '';

                // 배경 결정:
                //  - 강조 OFF: 가능 인원 수(c)에 따른 primary(주황) 보간
                //  - 강조 ON: 다른 사람들의 vote 색을 모두 차폐.
                //      · 강조 대상자의 가능 셀이면 secondary 보라 보간 (가상 인원 1/1로 풀 채도)
                //      · 그 외 active 셀(=강조 대상자가 빗금 처리될 셀 또는 미관여)은 heat-empty 중립 배경
                const bg = isHighlightActive
                  ? isHighlightedAvail
                    ? heatBackground(1, 1, true)
                    : 'var(--color-heat-empty)'
                  : heatBackground(c, totalN, false);

                const tooltipId = tipSlot === slot ? 'cell-tooltip' : undefined;

                return (
                  <button
                    key={slot}
                    type="button"
                    aria-label={
                      isDateMode
                        ? `${formatDateLabel(d)} 가능 ${c}명`
                        : `${formatDateLabel(d)} ${formatHourLabel(h)} 가능 ${c}명`
                    }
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
                    {/* 빨강 빗금(=다른 사람들의 불가 vote 합산)은 강조 OFF 일 때만 노출.
                        강조 ON 동안에는 다른 사람의 vote 정보를 모두 숨기고
                        강조 대상자의 응답에만 시각 집중. */}
                    {!isHighlightActive && hasUnavail && (
                      <span
                        aria-hidden
                        className="absolute inset-0 rounded-[4px] pattern-unavailable"
                      />
                    )}
                    {/* 강조된 참여자의 불가 셀: secondary(보라) 빗금 overlay.
                        모드 대칭 보정으로 'available' 응답자의 (active − availableSlots)도 여기에 들어옴. */}
                    {isHighlightedUnavail && (
                      <span
                        aria-hidden
                        className="absolute inset-0 rounded-[4px] pattern-highlight-unavailable"
                      />
                    )}
                    {/* 인원 수 라벨은 가능 vote 합산을 표시하므로 강조 ON 동안에는 숨김 */}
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
