'use client';
import * as React from 'react';
import { activeDates, expandHours, formatDateLabel, formatHourLabel, makeSlotKey } from '@/lib/dates';
import type { SlotKey } from '@/lib/types';

export type Mode = 'available' | 'unavailable';

interface TimeGridProps {
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  timeStart: number;
  timeEnd: number;
  available: Set<SlotKey>;
  unavailable: Set<SlotKey>;
  mode: Mode;
  onChange: (next: { available: Set<SlotKey>; unavailable: Set<SlotKey> }) => void;
  /** 드래그 상태 외부 노출 (CellTooltip 등 충돌 방지용) */
  onDragStateChange?: (isDragging: boolean) => void;
}

// 드래그 동작 모드
type PaintMode = 'paint' | 'erase';

export function TimeGrid({
  dateStart,
  dateEnd,
  excludedDates,
  timeStart,
  timeEnd,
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
  const hours = React.useMemo(() => expandHours(timeStart, timeEnd), [timeStart, timeEnd]);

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

  const cellSize = 48;
  const timeColW = 56;
  const headerH = 40;

  return (
    <div className="relative">
      <div
        className="overflow-x-auto rounded-lg border border-border bg-bg"
        // 그리드 외곽은 세로 스크롤 허용 (페이지 스크롤). 셀 자체는 touch-action: none.
        style={{ touchAction: 'pan-y' }}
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

                let bg = 'bg-surface';
                let extra = '';
                if (mode === 'available') {
                  if (isAvail) bg = 'bg-primary';
                  else if (isUnavail) extra = 'pattern-unavailable';
                } else {
                  if (isUnavail) {
                    bg = 'bg-danger-soft';
                    extra = 'pattern-unavailable-strong';
                  } else if (isAvail) {
                    bg = 'bg-primary-soft';
                  }
                }

                return (
                  <div
                    key={slot}
                    role="button"
                    tabIndex={0}
                    aria-label={`${formatDateLabel(d)} ${formatHourLabel(h)}`}
                    aria-pressed={mode === 'available' ? isAvail : isUnavail}
                    data-slot-key={slot}
                    className={[
                      'timegrid-cell rounded-[4px] border border-border transition-colors duration-150',
                      bg,
                      extra,
                    ].join(' ')}
                    style={{ height: cellSize, width: cellSize }}
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

export default TimeGrid;
