'use client';
import * as React from 'react';

export interface CellTooltipData {
  date: string; // YYYY-MM-DD
  hour: number; // 0~23
  /** 'date' 이벤트면 시간 부분 생략 ("5월 12일 (월)") */
  dateOnly?: boolean;
  availableNames: string[];
  unavailableNames: string[];
}

interface CellTooltipProps {
  open: boolean;
  data: CellTooltipData | null;
  /** anchor 셀 DOM (좌표 측정용) */
  anchor: HTMLElement | null;
  /** 닫기 콜백 (외부 영역 탭/Esc 등) */
  onClose: () => void;
  /** id (셀의 aria-describedby에 매핑) */
  id?: string;
}

const DOW_KO = ['일', '월', '화', '수', '목', '금', '토'];

function formatHeader(date: string, hour: number, dateOnly?: boolean): string {
  const d = new Date(date + 'T00:00:00Z');
  if (isNaN(d.getTime())) return dateOnly ? date : `${date} ${hour}시`;
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const dow = DOW_KO[d.getUTCDay()];
  if (dateOnly) return `${m}월 ${day}일 (${dow})`;
  return `${m}월 ${day}일 (${dow}) ${hour}시`;
}

/**
 * 이름 칩 안전 한계 — 50명 이내는 모두 그대로 노출.
 * 그 이상이면 앞 50명 + "외 N명" 폴백 칩 (DOM 폭주 방지, 비현실적인 케이스).
 */
const NAME_CHIP_LIMIT = 50;
function clampNames(names: string[]): { shown: string[]; rest: number } {
  if (names.length <= NAME_CHIP_LIMIT) return { shown: names, rest: 0 };
  return { shown: names.slice(0, NAME_CHIP_LIMIT), rest: names.length - NAME_CHIP_LIMIT };
}

/**
 * 셀에 hover/탭 시 위쪽에 떠 있는 popover.
 * 위치는 anchor 셀의 getBoundingClientRect로 계산하여 portal 없이 fixed 좌표로 그린다.
 * 위 공간 부족 시 셀 아래로 자동 반전.
 */
export function CellTooltip({ open, data, anchor, onClose, id }: CellTooltipProps) {
  const tipRef = React.useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = React.useState<{ left: number; top: number; placement: 'top' | 'bottom' } | null>(null);

  // 위치 계산
  React.useLayoutEffect(() => {
    if (!open || !anchor) {
      setPos(null);
      return;
    }
    const tipEl = tipRef.current;
    const rect = anchor.getBoundingClientRect();
    const tipW = tipEl?.offsetWidth ?? 280;
    const tipH = tipEl?.offsetHeight ?? 64;

    const margin = 8;
    const arrowGap = 6;
    let placement: 'top' | 'bottom' = 'top';
    let top = rect.top - tipH - arrowGap;
    if (top < margin) {
      placement = 'bottom';
      top = rect.bottom + arrowGap;
    }
    let left = rect.left + rect.width / 2 - tipW / 2;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    if (left < margin) left = margin;
    if (left + tipW > vw - margin) left = vw - margin - tipW;
    setPos({ left, top, placement });
  }, [open, anchor, data]);

  // Esc 닫힘 / 외부 탭 닫힘
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node | null;
      if (!t) return;
      if (anchor && anchor.contains(t)) return;
      if (tipRef.current && tipRef.current.contains(t)) return;
      onClose();
    };
    window.addEventListener('keydown', onKey);
    // 캡처 단계에서 받아 다른 탭 처리보다 먼저 닫힘
    window.addEventListener('pointerdown', onDown, true);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown, true);
    };
  }, [open, onClose, anchor]);

  if (!open || !data) return null;

  const { shown: availShown, rest: availRest } = clampNames(data.availableNames);
  const { shown: unavailShown, rest: unavailRest } = clampNames(data.unavailableNames);
  const empty = data.availableNames.length === 0 && data.unavailableNames.length === 0;

  return (
    <div
      ref={tipRef}
      id={id}
      role="tooltip"
      className="pointer-events-auto"
      style={{
        position: 'fixed',
        left: pos?.left ?? -9999,
        top: pos?.top ?? -9999,
        zIndex: 40,
        maxWidth: 280,
        background: 'var(--color-surface)',
        color: 'var(--color-fg)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        padding: '12px 14px',
        boxShadow: 'var(--shadow-lg)',
        opacity: pos ? 1 : 0,
        transition: 'opacity var(--duration-fast) var(--easing-standard)',
      }}
    >
      <div className="text-sm font-bold text-fg">
        {formatHeader(data.date, data.hour, data.dateOnly)}
      </div>

      {empty ? (
        <div className="text-xs text-muted mt-2">아직 응답 없음</div>
      ) : (
        <>
          {data.availableNames.length > 0 && (
            <div className="mt-2">
              <div className="text-xs font-semibold text-muted mb-1">
                가능 {data.availableNames.length}명
              </div>
              <div
                className="flex flex-wrap gap-1"
                style={{ maxHeight: 180, overflowY: 'auto' }}
              >
                {availShown.map((n) => (
                  <span
                    key={`a-${n}`}
                    className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold"
                    style={{
                      background: 'var(--color-secondary-soft)',
                      color: 'var(--color-secondary)',
                    }}
                  >
                    {n}
                  </span>
                ))}
                {availRest > 0 && (
                  <span
                    className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold"
                    style={{
                      background: 'var(--color-secondary-soft)',
                      color: 'var(--color-secondary)',
                    }}
                  >
                    외 {availRest}명
                  </span>
                )}
              </div>
            </div>
          )}

          {data.unavailableNames.length > 0 && (
            <div className="mt-2">
              <div className="text-xs font-semibold text-muted mb-1">
                불가능 {data.unavailableNames.length}명
              </div>
              <div
                className="flex flex-wrap gap-1"
                style={{ maxHeight: 180, overflowY: 'auto' }}
              >
                {unavailShown.map((n) => (
                  <span
                    key={`u-${n}`}
                    className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold"
                    style={{
                      background: 'var(--color-surface-sunken)',
                      color: 'var(--color-fg-soft)',
                    }}
                  >
                    {n}
                  </span>
                ))}
                {unavailRest > 0 && (
                  <span
                    className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold"
                    style={{
                      background: 'var(--color-surface-sunken)',
                      color: 'var(--color-fg-soft)',
                    }}
                  >
                    외 {unavailRest}명
                  </span>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default CellTooltip;
