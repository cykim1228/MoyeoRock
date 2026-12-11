'use client';
import * as React from 'react';
import { activeDates, expandHours, formatDateLabel, formatHourLabel, makeSlotKey } from '@/lib/dates';
import type { Granularity, SlotKey } from '@/lib/types';
import { HorizontalScrollOverlay } from './HorizontalScrollOverlay';
import { CalendarGrid } from './CalendarGrid';

export type Mode = 'available' | 'unavailable';

interface TimeGridProps {
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  timeStart: number;
  timeEnd: number;
  /** 'hour' (기본): 시간 컬럼 그대로. 'date': 시간 라벨 숨김 + 각 날짜 단일 큰 셀(슬롯키 `YYYY-MM-DD@00`) */
  granularity?: Granularity;
  available: Set<SlotKey>;
  unavailable: Set<SlotKey>;
  mode: Mode;
  onChange: (next: { available: Set<SlotKey>; unavailable: Set<SlotKey> }) => void;
  /** 드래그 상태 외부 노출 (CellTooltip 등 충돌 방지용) */
  onDragStateChange?: (isDragging: boolean) => void;
}

// 드래그 동작 모드
type PaintMode = 'paint' | 'erase';

const DOW_KO = ['일', '월', '화', '수', '목', '금', '토'];

export function TimeGrid({
  dateStart,
  dateEnd,
  excludedDates,
  timeStart,
  timeEnd,
  granularity = 'hour',
  available,
  unavailable,
  mode,
  onChange,
  onDragStateChange,
}: TimeGridProps) {
  const dates = React.useMemo(
    () => activeDates(dateStart, dateEnd, excludedDates),
    [dateStart, dateEnd, excludedDates],
  );
  // 'date' 모드는 각 날짜 단일 슬롯 → hour 0 하나만 사용 (슬롯키 'YYYY-MM-DD@00')
  const hours = React.useMemo(
    () => (granularity === 'date' ? [0] : expandHours(timeStart, timeEnd)),
    [granularity, timeStart, timeEnd],
  );
  const isDateMode = granularity === 'date';

  // 최신 상태를 ref로 추적 (드래그 중 stale closure 회피)
  const availRef = React.useRef(available);
  const unavailRef = React.useRef(unavailable);
  const modeRef = React.useRef(mode);
  React.useEffect(() => {
    availRef.current = available;
  }, [available]);
  React.useEffect(() => {
    unavailRef.current = unavailable;
  }, [unavailable]);
  React.useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const isDraggingRef = React.useRef(false);
  const paintModeRef = React.useRef<PaintMode>('paint');
  // 같은 드래그 동안 이미 처리한 슬롯 — 중복 paint/erase 방지
  const visitedRef = React.useRef<Set<SlotKey>>(new Set());

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  // 가로 스크롤 컨테이너(.timegrid-scroll) ref — 좌우 이동 버튼/edge fade 용 (hour 모드 전용)
  const scrollRef = React.useRef<HTMLDivElement | null>(null);

  // 단일 셀 적용 (paintMode에 따라 add/delete) — 변경 없을 시 no-op
  const applySlot = React.useCallback(
    (slot: SlotKey) => {
      const visited = visitedRef.current;
      if (visited.has(slot)) return; // 같은 드래그 중 같은 셀 중복 적용 차단
      visited.add(slot);

      const m = modeRef.current;
      const target = m === 'available' ? new Set(availRef.current) : new Set(unavailRef.current);
      const other = m === 'available' ? new Set(unavailRef.current) : new Set(availRef.current);
      const before = target.has(slot);
      if (paintModeRef.current === 'paint') {
        if (before) return; // 이미 켜져 있음
        target.add(slot);
        if (other.has(slot)) other.delete(slot); // 상호 배타
      } else {
        if (!before) return; // 이미 꺼져 있음
        target.delete(slot);
      }
      const nextAvail = m === 'available' ? target : other;
      const nextUnavail = m === 'available' ? other : target;
      // ref 즉시 갱신 (다음 셀 진입 전에 최신 상태 반영)
      availRef.current = nextAvail;
      unavailRef.current = nextUnavail;
      onChange({ available: nextAvail, unavailable: nextUnavail });
    },
    [onChange],
  );

  // 좌표로 셀 식별 — data-slot-key 속성을 가진 가장 가까운 부모를 찾음
  const slotFromPoint = React.useCallback((clientX: number, clientY: number): SlotKey | null => {
    const el = document.elementFromPoint(clientX, clientY);
    if (!el) return null;
    const target = (el as HTMLElement).closest('[data-slot-key]') as HTMLElement | null;
    if (!target) return null;
    // 그리드 컨테이너 외부의 다른 timegrid 셀과 충돌 방지
    if (containerRef.current && !containerRef.current.contains(target)) return null;
    return target.dataset.slotKey ?? null;
  }, []);

  const startDrag = React.useCallback(
    (slot: SlotKey) => {
      const m = modeRef.current;
      const set = m === 'available' ? availRef.current : unavailRef.current;
      paintModeRef.current = set.has(slot) ? 'erase' : 'paint';
      isDraggingRef.current = true;
      visitedRef.current = new Set();
      onDragStateChange?.(true);
      applySlot(slot);
    },
    [applySlot, onDragStateChange],
  );

  const endDrag = React.useCallback(() => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    visitedRef.current = new Set();
    onDragStateChange?.(false);
  }, [onDragStateChange]);

  // 컨테이너 단일 핸들러 — 모든 셀에 대해 동작
  const onContainerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // 마우스 우클릭 등은 무시
    if (e.button !== undefined && e.button !== 0) return;
    const slot = slotFromPoint(e.clientX, e.clientY);
    if (!slot) return;
    e.preventDefault(); // touch 스크롤/long-press 컨텍스트 메뉴 차단
    startDrag(slot);
  };

  // pointermove는 window 레벨에서 받음 — 그리드 밖으로 나가도 드래그 유지
  React.useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const slot = slotFromPoint(e.clientX, e.clientY);
      if (slot) {
        e.preventDefault();
        applySlot(slot);
      }
    };
    const onEnd = () => {
      endDrag();
    };
    // passive: false — preventDefault 가능
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
  }, [applySlot, endDrag, slotFromPoint]);

  // 모드/마운트 해제 시 드래그 상태 정리
  React.useEffect(() => {
    return () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        onDragStateChange?.(false);
      }
    };
  }, [onDragStateChange]);

  // ── date 모드: 캘린더 그리드 ──
  if (isDateMode) {
    return (
      <div
        ref={containerRef}
        onPointerDown={onContainerPointerDown}
        className="relative"
      >
        <CalendarGrid
          dateStart={dateStart}
          dateEnd={dateEnd}
          excludedDates={excludedDates}
          ariaLabel={mode === 'available' ? '가능한 날짜 선택' : '안 되는 날짜 선택'}
          renderActiveCell={({ date, day, dow, slotKey }) => {
            const isAvail = available.has(slotKey);
            const isUnavail = unavailable.has(slotKey);

            let bgClass = 'bg-surface';
            let extraClass = '';
            let inlineBg: string | undefined;
            let dayNumberClass = 'text-fg';
            let title = '';

            if (mode === 'available') {
              if (isAvail) {
                bgClass = 'bg-primary';
                dayNumberClass = 'text-on-primary';
                title = '가능 (체크)';
              } else if (isUnavail) {
                bgClass = '';
                extraClass = 'pattern-unavailable';
                title = '불가 (이전 응답)';
              } else {
                // 자동 불가 — 옅은 danger tint
                bgClass = '';
                inlineBg = 'var(--color-auto-unavailable)';
                title = '자동 불가';
              }
            } else {
              if (isUnavail) {
                bgClass = 'bg-danger-soft';
                extraClass = 'pattern-unavailable-strong';
                title = '안 되는 시간 (체크)';
              } else {
                // 자동 가능 — 옅은 primary tint
                bgClass = '';
                inlineBg = 'var(--color-auto-available)';
                title = '자동 가능';
              }
            }

            const dowKo = DOW_KO[dow];
            const ariaLabel = `${formatDateLabel(date)} ${title}`;
            void day;
            void dowKo;

            return {
              bgClass,
              inlineBg,
              extraClass,
              dayNumberClass,
              ariaLabel,
              ariaPressed: mode === 'available' ? isAvail : isUnavail,
            };
          }}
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
        // 컨테이너: 가로 스크롤만 허용 (touch-action: pan-x via .timegrid-scroll).
        // 셀(.timegrid-cell)은 touch-action: none 으로 paint 보장.
        // 하단에 항시 보이는 가로 스크롤바로 모바일에서 우측 잘림 영역으로의 이동을 안내.
        // + HorizontalScrollOverlay 가 좌/우 이동 버튼과 edge fade 를 겹쳐 띄움.
      >
        <div
          ref={containerRef}
          onPointerDown={onContainerPointerDown}
          className="relative"
          style={{
            display: 'grid',
            gridTemplateColumns: `${timeColW}px repeat(${dates.length}, ${cellSize}px)`,
            gap: 2,
            background: 'var(--color-bg)',
            padding: 2,
          }}
        >
          {/* 헤더: 좌상 빈 칸 */}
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
          {/* 헤더: 날짜 칼럼 */}
          {dates.map((d) => (
            <div
              key={`h-${d}`}
              className="bg-surface border-b border-border flex items-center justify-center text-xs font-semibold text-fg leading-tight text-center"
              style={{ height: headerH, position: 'sticky', top: 0, zIndex: 2 }}
            >
              <span>{formatDateLabel(d)}</span>
            </div>
          ))}

          {/* 본문 행 */}
          {hours.map((h) => (
            <React.Fragment key={`row-${h}`}>
              {/* 시간 라벨 (sticky 좌측) */}
              <div
                className="bg-surface text-xs font-mono text-fg-soft flex items-center justify-end pr-2 border-r border-border"
                style={{
                  height: cellSize,
                  position: 'sticky',
                  left: 0,
                  zIndex: 1,
                }}
              >
                {formatHourLabel(h)}
              </div>

              {dates.map((d) => {
                const slot = makeSlotKey(d, h);
                const isAvail = available.has(slot);
                const isUnavail = unavailable.has(slot);

                // 셀 상태(시각) — 모드별 의미를 직관적으로 (두 모드 완전 대칭):
                //  available 모드:
                //   · 체크: bg-primary (가능)
                //   · 빈 칸 = 자동 불가: 옅은 danger tint (사용자가 직접 칠한 게 아니라 자동 처리됨을 시각화)
                //  unavailable 모드:
                //   · 체크: bg-danger-soft + 빗금 (안 됨)
                //   · 빈 칸 = 자동 가능: 옅은 primary tint
                let bgClass = 'bg-surface';
                let extraClass = '';
                let inlineBg: string | undefined;
                let title = '';

                if (mode === 'available') {
                  if (isAvail) {
                    bgClass = 'bg-primary';
                    title = '가능 (체크)';
                  } else if (isUnavail) {
                    extraClass = 'pattern-unavailable';
                    title = '불가 (이전 응답)';
                  } else {
                    // 자동 불가 — 옅은 danger tint
                    bgClass = '';
                    inlineBg = 'var(--color-auto-unavailable)';
                    title = '자동 불가';
                  }
                } else {
                  if (isUnavail) {
                    bgClass = 'bg-danger-soft';
                    extraClass = 'pattern-unavailable-strong';
                    title = '안 되는 시간 (체크)';
                  } else {
                    // 자동 가능 — 옅은 primary tint
                    bgClass = '';
                    inlineBg = 'var(--color-auto-available)';
                    title = '자동 가능';
                  }
                }

                return (
                  <div
                    key={slot}
                    role="button"
                    tabIndex={0}
                    aria-label={`${formatDateLabel(d)} ${formatHourLabel(h)} ${title}`}
                    aria-pressed={mode === 'available' ? isAvail : isUnavail}
                    data-slot-key={slot}
                    title={title}
                    className={[
                      'timegrid-cell rounded-[4px] border border-border transition-colors duration-150',
                      bgClass,
                      extraClass,
                    ].join(' ')}
                    style={{
                      height: cellSize,
                      width: cellSize,
                      ...(inlineBg ? { background: inlineBg } : {}),
                    }}
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
      {/* 좌/우 이동 버튼 + edge fade (sibling — 부모는 relative) */}
      <HorizontalScrollOverlay scrollRef={scrollRef} />
    </div>
  );
}

export default TimeGrid;
