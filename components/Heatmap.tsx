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
import type { ResponsePublic, SlotKey } from '@/lib/types';
import { CellTooltip, type CellTooltipData } from './CellTooltip';

interface HeatmapProps {
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  timeStart: number;
  timeEnd: number;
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
 * N = 응답 총 인원, c = 셀의 가능 인원, r = c/N
 *   c == 0 → heat-empty (`#F4EFE6`)
 *   c >  0 → rgba(255, 122, 102, 0.15 + r * 0.75)
 */
function heatBackground(countAvail: number, totalN: number): string {
  if (countAvail <= 0 || totalN <= 0) return 'var(--color-heat-empty)';
  const r = Math.max(0, Math.min(1, countAvail / totalN));
  const alpha = 0.15 + r * 0.75;
  return `rgba(255, 122, 102, ${alpha.toFixed(3)})`;
}

export function Heatmap({
  dateStart,
  dateEnd,
  excludedDates,
  timeStart,
  timeEnd,
  responses,
  myEmailMasked,
  highlightedEmail,
  isDragging = false,
}: HeatmapProps) {
  const dates = React.useMemo(
    () => activeDates(dateStart, dateEnd, excludedDates),
    [dateStart, dateEnd, excludedDates],
  );
  const hours = React.useMemo(() => expandHours(timeStart, timeEnd), [timeStart, timeEnd]);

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
  const hAvail = React.useMemo(
    () => new Set(highlight?.availableSlots ?? []),
    [highlight],
  );
  const hUnavail = React.useMemo(
    () => new Set(highlight?.unavailableSlots ?? []),
    [highlight],
  );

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
      availableNames: stat?.availableNames ?? [],
      unavailableNames: stat?.unavailableNames ?? [],
    };
  }, [tipSlot, statBySlot]);

  const cellSize = 48;
  const timeColW = 56;
  const headerH = 40;

  return (
    <div className="relative">
      <div className="overflow-x-auto rounded-lg border border-border bg-bg">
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

                const borderClass = isMine
                  ? 'outline outline-[3px] outline-primary -outline-offset-[3px]'
                  : isHighlightedAvail
                    ? 'outline outline-[3px] outline-secondary -outline-offset-[3px]'
                    : '';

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
                      background: heatBackground(c, totalN),
                    }}
                  >
                    {hasUnavail && (
                      <span
                        aria-hidden
                        className={[
                          'absolute inset-0 rounded-[4px]',
                          isHighlightedUnavail
                            ? 'pattern-unavailable-strong'
                            : 'pattern-unavailable',
                        ].join(' ')}
                      />
                    )}
                    {c > 0 && (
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
