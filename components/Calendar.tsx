'use client';
import * as React from 'react';
import { todayLocalISODate as todayFromValidation } from '@/lib/validation';

/**
 * Calendar — 커스텀 캘린더 위젯 (§34)
 *
 * timezone-safe: 모든 날짜 계산은 로컬(`new Date(Y, M-1, D)`) 기준.
 * 날짜 문자열은 `YYYY-MM-DD` 직접 패딩으로 만든다(ISO/UTC 변환 없음).
 */

export interface CalendarProps {
  /** 선택된 값 (YYYY-MM-DD) 또는 null */
  value: string | null;
  /** 선택 시 호출. v는 YYYY-MM-DD */
  onChange: (v: string) => void;
  /** 비활성 시작 경계 (포함). 이 값보다 이전 날짜는 비활성. */
  minDate?: string;
  /** range 시각화 — 이 캘린더에서 사용할 시작점 (보통 종료일 캘린더에 dateStart를 넘김) */
  rangeStart?: string | null;
  /** range 시각화 — 이 캘린더에서 사용할 종료점 (보통 시작일 캘린더에 dateEnd를 넘김) */
  rangeEnd?: string | null;
  /** 접근성 라벨 (예: "시작일", "종료일") */
  label?: string;
}

const DOW_KO = ['일', '월', '화', '수', '목', '금', '토'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function fmtYMD(year: number, month1: number, day: number): string {
  return `${year}-${pad2(month1)}-${pad2(day)}`;
}

function parseYMD(s: string): { y: number; m: number; d: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split('-').map((x) => Number(x));
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
  return { y, m, d };
}

/** 로컬 자정 기준 오늘 — YYYY-MM-DD (lib/validation.ts와 단일 진입점 공유) */
export const todayLocalISODate = todayFromValidation;

/** 비교: a < b 사전식 (YYYY-MM-DD라면 사전식 = 시간순) */
function ymdLess(a: string, b: string): boolean {
  return a < b;
}

interface MonthCell {
  ymd: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  inRange: boolean;
  isRangeStart: boolean;
  isRangeEnd: boolean;
  disabled: boolean;
}

function buildMonthCells(
  viewYear: number,
  viewMonth1: number, // 1~12
  opts: {
    selected: string | null;
    today: string;
    minDate: string | null;
    rangeStart: string | null;
    rangeEnd: string | null;
  },
): MonthCell[] {
  const firstOfMonth = new Date(viewYear, viewMonth1 - 1, 1);
  // 첫 주 일요일까지 백트래킹
  const startWeekday = firstOfMonth.getDay(); // 0=일
  const gridStart = new Date(viewYear, viewMonth1 - 1, 1 - startWeekday);

  const cells: MonthCell[] = [];
  // 6주 × 7일 = 42칸 고정
  for (let i = 0; i < 42; i++) {
    const cur = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i,
    );
    const ymd = fmtYMD(
      cur.getFullYear(),
      cur.getMonth() + 1,
      cur.getDate(),
    );
    const inMonth = cur.getMonth() + 1 === viewMonth1 && cur.getFullYear() === viewYear;
    const isToday = ymd === opts.today;
    const isSelected = opts.selected != null && opts.selected === ymd;
    let inRange = false;
    let isRangeStart = false;
    let isRangeEnd = false;
    if (opts.rangeStart && opts.rangeEnd) {
      // range는 selected가 한쪽 끝일 수도 있고, 다른 한쪽이 다른 캘린더의 값일 수도 있음
      // rangeStart <= ymd <= rangeEnd 인 경우 range 안
      if (!ymdLess(ymd, opts.rangeStart) && !ymdLess(opts.rangeEnd, ymd)) {
        inRange = true;
      }
      if (ymd === opts.rangeStart) isRangeStart = true;
      if (ymd === opts.rangeEnd) isRangeEnd = true;
    }
    const disabled =
      opts.minDate != null && ymdLess(ymd, opts.minDate);
    cells.push({
      ymd,
      day: cur.getDate(),
      inMonth,
      isToday,
      isSelected,
      inRange,
      isRangeStart,
      isRangeEnd,
      disabled,
    });
  }
  return cells;
}

export function Calendar({
  value,
  onChange,
  minDate,
  rangeStart,
  rangeEnd,
  label,
}: CalendarProps) {
  const today = React.useMemo(() => todayLocalISODate(), []);

  // 표시 월의 초기값 = value 가 있으면 value, 아니면 minDate, 아니면 today
  const initialAnchor = value || minDate || today;
  const initial = parseYMD(initialAnchor);
  const [viewYear, setViewYear] = React.useState<number>(
    initial ? initial.y : new Date().getFullYear(),
  );
  const [viewMonth1, setViewMonth1] = React.useState<number>(
    initial ? initial.m : new Date().getMonth() + 1,
  );

  // value 가 변하면 표시 월도 그 달로 (단, 사용자가 이미 다른 달을 보고 있으면 그대로 두는 편이 자연스러움 → 변경 안 함)
  // minDate 가 viewMonth보다 이후로 바뀌면 viewMonth를 minDate 월로 강제
  React.useEffect(() => {
    if (!minDate) return;
    const m = parseYMD(minDate);
    if (!m) return;
    const viewYM = viewYear * 100 + viewMonth1;
    const minYM = m.y * 100 + m.m;
    if (viewYM < minYM) {
      setViewYear(m.y);
      setViewMonth1(m.m);
    }
  }, [minDate, viewYear, viewMonth1]);

  const cells = React.useMemo(
    () =>
      buildMonthCells(viewYear, viewMonth1, {
        selected: value,
        today,
        minDate: minDate ?? null,
        rangeStart: rangeStart ?? null,
        rangeEnd: rangeEnd ?? null,
      }),
    [viewYear, viewMonth1, value, today, minDate, rangeStart, rangeEnd],
  );

  // ◀ 비활성: 표시 월 == minDate 월
  const prevDisabled = React.useMemo(() => {
    if (!minDate) return false;
    const m = parseYMD(minDate);
    if (!m) return false;
    return viewYear === m.y && viewMonth1 === m.m;
  }, [minDate, viewYear, viewMonth1]);

  const goPrevMonth = () => {
    if (prevDisabled) return;
    if (viewMonth1 === 1) {
      setViewYear(viewYear - 1);
      setViewMonth1(12);
    } else {
      setViewMonth1(viewMonth1 - 1);
    }
    setFocused(null);
  };
  const goNextMonth = () => {
    if (viewMonth1 === 12) {
      setViewYear(viewYear + 1);
      setViewMonth1(1);
    } else {
      setViewMonth1(viewMonth1 + 1);
    }
    setFocused(null);
  };

  // ── 키보드 포커스 ──
  const [focused, setFocused] = React.useState<string | null>(null);
  // value가 바뀌면 포커스 동기화
  React.useEffect(() => {
    if (value) setFocused(value);
  }, [value]);

  const moveFocus = (deltaDays: number) => {
    const base = focused ?? value ?? today;
    const p = parseYMD(base);
    if (!p) return;
    const d = new Date(p.y, p.m - 1, p.d + deltaDays);
    const nextY = d.getFullYear();
    const nextM = d.getMonth() + 1;
    const nextD = d.getDate();
    const nextYMD = fmtYMD(nextY, nextM, nextD);
    if (minDate && ymdLess(nextYMD, minDate)) return;
    setFocused(nextYMD);
    // 월 경계 넘으면 표시 월 이동
    if (nextY !== viewYear || nextM !== viewMonth1) {
      setViewYear(nextY);
      setViewMonth1(nextM);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault();
        moveFocus(-1);
        break;
      case 'ArrowRight':
        e.preventDefault();
        moveFocus(1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        moveFocus(-7);
        break;
      case 'ArrowDown':
        e.preventDefault();
        moveFocus(7);
        break;
      case 'Enter':
      case ' ':
        if (focused) {
          e.preventDefault();
          const p = parseYMD(focused);
          if (!p) return;
          if (minDate && ymdLess(focused, minDate)) return;
          onChange(focused);
        }
        break;
      default:
    }
  };

  const gridLabel = label ? `${label} 선택` : '날짜 선택';

  return (
    <div
      className="bg-surface border border-border"
      style={{
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-md)',
        padding: '16px 12px',
        maxWidth: '320px',
        width: '100%',
      }}
    >
      {/* 헤더 — 월 이동 */}
      <div
        className="flex items-center justify-between"
        style={{ marginBottom: '12px' }}
      >
        <button
          type="button"
          aria-label="이전 달"
          onClick={goPrevMonth}
          disabled={prevDisabled}
          className={[
            'inline-flex items-center justify-center rounded-full text-fg transition-colors',
            prevDisabled
              ? 'opacity-40 cursor-not-allowed'
              : 'hover:bg-surface-sunken',
          ].join(' ')}
          style={{ width: '36px', height: '36px' }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M15 18L9 12L15 6" />
          </svg>
        </button>
        <div
          className="text-base font-medium text-fg"
          aria-live="polite"
        >
          {viewYear}년 {viewMonth1}월
        </div>
        <button
          type="button"
          aria-label="다음 달"
          onClick={goNextMonth}
          className="inline-flex items-center justify-center rounded-full text-fg hover:bg-surface-sunken transition-colors"
          style={{ width: '36px', height: '36px' }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M9 18L15 12L9 6" />
          </svg>
        </button>
      </div>

      {/* 요일 라벨 */}
      <div
        role="presentation"
        className="grid"
        style={{
          gridTemplateColumns: 'repeat(7, 1fr)',
          marginBottom: '8px',
        }}
      >
        {DOW_KO.map((d) => (
          <div
            key={d}
            className="text-xs font-medium text-muted text-center"
            style={{ height: '24px', lineHeight: '24px' }}
          >
            {d}
          </div>
        ))}
      </div>

      {/* 본문 — 6주 × 7일 그리드 */}
      <div
        role="grid"
        aria-label={gridLabel}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="grid focus:outline-none"
        style={{
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: '4px',
        }}
      >
        {cells.map((c, idx) => {
          // 다른 달 + 비활성 처리
          const isOtherMonth = !c.inMonth;
          const isDisabled = c.disabled;

          const baseStyle: React.CSSProperties = {
            aspectRatio: '1 / 1',
            minHeight: '36px',
            borderRadius: 'var(--radius-md)',
            fontSize: '14px',
            lineHeight: '20px',
            textAlign: 'center',
          };

          // 색상/스타일 결정
          const classes: string[] = ['inline-flex items-center justify-center transition-colors'];
          const inlineStyle: React.CSSProperties = { ...baseStyle };

          if (c.isSelected) {
            // 상태 3: 선택됨
            classes.push('font-bold text-on-primary');
            inlineStyle.backgroundColor = 'var(--color-primary)';
          } else if (c.inRange) {
            // 상태 4: range 사이
            classes.push('text-fg');
            inlineStyle.backgroundColor = 'var(--color-primary-soft)';
            // range 양 끝 셀이 아닌 사이 셀은 라운드 0 — 단, 시작/끝 셀의 라운드는 isSelected에서 이미 처리됨
            inlineStyle.borderRadius = '0';
          } else if (c.isToday) {
            // 상태 2: 오늘 (선택/range 아닌 경우)
            classes.push('font-medium text-fg hover:bg-surface-sunken');
            inlineStyle.boxShadow = 'inset 0 0 0 1.5px var(--color-primary)';
          } else if (isDisabled) {
            // 상태 5: 비활성
            classes.push('text-muted cursor-not-allowed');
            inlineStyle.opacity = 0.3;
          } else if (isOtherMonth) {
            // 상태 6: 다른 달
            classes.push('text-fg-soft hover:bg-surface-sunken');
            inlineStyle.opacity = 0.4;
          } else {
            // 상태 1: 기본
            classes.push('font-medium text-fg hover:bg-surface-sunken');
          }

          // 다른 달 + 비활성 동시: opacity 0.3 우선
          if (isOtherMonth && isDisabled) {
            inlineStyle.opacity = 0.3;
          }

          const isFocused = focused === c.ymd;
          if (isFocused) {
            inlineStyle.boxShadow =
              (inlineStyle.boxShadow ? inlineStyle.boxShadow + ', ' : '') +
              'var(--shadow-focus)';
          }

          const ariaLabelDate = (() => {
            const p = parseYMD(c.ymd);
            if (!p) return c.ymd;
            const dayOfWeek = DOW_KO[
              new Date(p.y, p.m - 1, p.d).getDay()
            ];
            return `${p.y}년 ${p.m}월 ${p.d}일 ${dayOfWeek}요일`;
          })();

          return (
            <button
              key={c.ymd + '-' + idx}
              type="button"
              role="gridcell"
              aria-label={ariaLabelDate}
              aria-selected={c.isSelected}
              aria-disabled={isDisabled}
              aria-current={c.isToday ? 'date' : undefined}
              tabIndex={-1}
              disabled={isDisabled}
              onClick={() => {
                if (isDisabled) return;
                setFocused(c.ymd);
                onChange(c.ymd);
              }}
              className={classes.join(' ')}
              style={inlineStyle}
            >
              {c.day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default Calendar;
