'use client';
import * as React from 'react';

/**
 * CalendarGrid — date 모드(시간대 무관) 전용 월별 캘린더 그리드.
 *
 * TimeGrid(참여하기) / Heatmap(참여 현황)이 같은 월 캘린더 레이아웃을 공유한다.
 * 시간대(hour) 모드는 이 컴포넌트를 사용하지 않는다.
 *
 * 책임:
 *  - 이벤트 활성 날짜 범위(dateStart~dateEnd 사이, excludedDates 제외)를 받아
 *    걸쳐 있는 모든 월을 자동으로 펼쳐서 표준 월간 달력(Sun=일~Sat=토 7열)으로 렌더.
 *  - 한 달 = 그리드 1개, 두 달 이상 = 그리드 N개를 세로로 쌓고 각자 요일 헤더 반복.
 *  - 각 셀에 대해 "활성"이면 renderActiveCell 콜백으로 외부 렌더링을 위임.
 *    활성 셀에는 data-slot-key (`YYYY-MM-DD@00`)가 자동 부여되어
 *    TimeGrid의 드래그 paint(slotFromPoint)가 그대로 동작한다.
 *  - 활성이 아닌 셀(이벤트 범위 밖, 다른 달, excludedDates에 포함)은 본 컴포넌트가
 *    공통 muted 처리로 렌더 (data-slot-key 미부여 → 드래그 자동 스킵).
 */

const DOW_KO = ['일', '월', '화', '수', '목', '금', '토'] as const;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function ymd(year: number, month1: number, day: number): string {
  return `${year}-${pad2(month1)}-${pad2(day)}`;
}

function parseYMD(s: string): { y: number; m: number; d: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split('-').map((x) => Number(x));
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
  return { y, m, d };
}

/** dateStart~dateEnd 사이에 걸치는 모든 (년, 월) 쌍을 시간순으로. */
function spanMonths(
  dateStart: string,
  dateEnd: string,
): Array<{ year: number; month1: number }> {
  const s = parseYMD(dateStart);
  const e = parseYMD(dateEnd);
  if (!s || !e) return [];
  const out: Array<{ year: number; month1: number }> = [];
  let y = s.y;
  let m = s.m;
  // 안전장치 — 이벤트 범위가 5년을 넘기면 그냥 5년치만
  const limit = 12 * 5;
  let count = 0;
  while ((y < e.y || (y === e.y && m <= e.m)) && count < limit) {
    out.push({ year: y, month1: m });
    if (m === 12) {
      y += 1;
      m = 1;
    } else {
      m += 1;
    }
    count += 1;
  }
  return out;
}

interface MonthCellInfo {
  ymd: string; // YYYY-MM-DD
  day: number; // 1~31
  inMonth: boolean; // 이번 월 셀인가
  /** 이벤트 범위(dateStart~dateEnd) 안에 있고 excludedDates에 없으면 true */
  isActive: boolean;
  /** excludedDates에 포함됨 — 시각 strike-through 용 */
  isExcluded: boolean;
  dow: number; // 0=일, 6=토
}

function buildMonth(
  year: number,
  month1: number,
  opts: {
    dateStart: string;
    dateEnd: string;
    excludedSet: Set<string>;
  },
): MonthCellInfo[] {
  const firstOfMonth = new Date(year, month1 - 1, 1);
  const startWeekday = firstOfMonth.getDay(); // 0=일
  const gridStart = new Date(year, month1 - 1, 1 - startWeekday);

  const out: MonthCellInfo[] = [];
  for (let i = 0; i < 42; i++) {
    const cur = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i,
    );
    const cy = cur.getFullYear();
    const cm = cur.getMonth() + 1;
    const cd = cur.getDate();
    const key = ymd(cy, cm, cd);
    const inMonth = cy === year && cm === month1;
    const isExcluded = opts.excludedSet.has(key);
    // 활성 = 이번 월 셀 + 이벤트 범위 내 + excluded 아님
    const inRange = key >= opts.dateStart && key <= opts.dateEnd;
    const isActive = inMonth && inRange && !isExcluded;
    out.push({
      ymd: key,
      day: cd,
      inMonth,
      isActive,
      isExcluded,
      dow: cur.getDay(),
    });
  }
  return out;
}

export interface CalendarGridCellRender {
  /**
   * 활성 셀 렌더링.
   *  - 반환된 노드가 셀 내부에 그대로 들어감.
   *  - 외곽 div는 CalendarGrid가 제공 (data-slot-key, role 등 부여).
   * @param info 셀 정보
   * @param slotKey "YYYY-MM-DD@00" — 호출자가 다시 만들 필요 없게 그대로 전달
   */
  (info: { date: string; day: number; dow: number; slotKey: string }): {
    /** 셀 배경 — Tailwind 클래스 형태, 'bg-primary' 등. 빈 문자열이면 배경 없음 */
    bgClass?: string;
    /** 셀 배경 inline (bgClass와 함께 쓰면 inline이 우선). e.g. 'rgba(...)' */
    inlineBg?: string;
    /** 추가 클래스 (빗금 패턴, outline 등) */
    extraClass?: string;
    /** 추가 inline style */
    extraStyle?: React.CSSProperties;
    /** day number 색상 클래스 (기본 'text-fg'). 'text-white', 'text-fg-soft' 등 */
    dayNumberClass?: string;
    /** aria-label (예: "5월 12일 (월) 가능 3명") */
    ariaLabel?: string;
    /** aria-pressed */
    ariaPressed?: boolean;
    /** 우상단 등 추가 컨텐츠 (Heatmap 인원 수 카운터). day number 위에 absolute로 얹힘 */
    overlay?: React.ReactNode;
    /** 클릭 핸들러 (Heatmap 등). 없으면 div 렌더, 있으면 button 렌더 */
    onClick?: (el: HTMLElement) => void;
    /** Heatmap의 hover 툴팁용 — 마우스/포커스 콜백 */
    onMouseEnter?: (el: HTMLElement) => void;
    onMouseLeave?: () => void;
    onFocus?: (el: HTMLElement) => void;
    onBlur?: () => void;
    /** aria-describedby */
    ariaDescribedBy?: string;
  };
}

export interface CalendarGridProps {
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  /** 활성 셀 렌더 위임 */
  renderActiveCell: CalendarGridCellRender;
  /** 그리드 라벨 (a11y) — 기본 "날짜 선택" */
  ariaLabel?: string;
  /** 컨테이너 추가 클래스 */
  className?: string;
}

export const CalendarGrid = React.forwardRef<HTMLDivElement, CalendarGridProps>(
  function CalendarGrid(
    { dateStart, dateEnd, excludedDates, renderActiveCell, ariaLabel, className },
    ref,
  ) {
    const excludedSet = React.useMemo(
      () => new Set(excludedDates),
      [excludedDates],
    );
    const months = React.useMemo(
      () => spanMonths(dateStart, dateEnd),
      [dateStart, dateEnd],
    );

    return (
      <div
        ref={ref}
        className={[
          'rounded-lg border border-border bg-bg',
          'w-full max-w-[520px] mx-auto',
          className ?? '',
        ].join(' ')}
        style={{ padding: 12 }}
      >
        {months.map(({ year, month1 }, idx) => (
          <CalendarMonth
            key={`${year}-${month1}`}
            year={year}
            month1={month1}
            dateStart={dateStart}
            dateEnd={dateEnd}
            excludedSet={excludedSet}
            renderActiveCell={renderActiveCell}
            ariaLabel={ariaLabel ?? '날짜 선택'}
            isFirst={idx === 0}
          />
        ))}
      </div>
    );
  },
);

interface CalendarMonthProps {
  year: number;
  month1: number;
  dateStart: string;
  dateEnd: string;
  excludedSet: Set<string>;
  renderActiveCell: CalendarGridCellRender;
  ariaLabel: string;
  isFirst: boolean;
}

function CalendarMonth({
  year,
  month1,
  dateStart,
  dateEnd,
  excludedSet,
  renderActiveCell,
  ariaLabel,
  isFirst,
}: CalendarMonthProps) {
  const cells = React.useMemo(
    () => buildMonth(year, month1, { dateStart, dateEnd, excludedSet }),
    [year, month1, dateStart, dateEnd, excludedSet],
  );

  return (
    <div style={{ marginTop: isFirst ? 0 : 16 }}>
      {/* 월 헤더 */}
      <div
        className="text-base font-semibold text-fg"
        style={{ marginBottom: 8, paddingLeft: 4 }}
        aria-live="polite"
      >
        {year}년 {month1}월
      </div>

      {/* 요일 헤더 — 매 월마다 반복 */}
      <div
        role="presentation"
        className="grid"
        style={{
          gridTemplateColumns: 'repeat(7, 1fr)',
          marginBottom: 4,
        }}
      >
        {DOW_KO.map((d, i) => (
          <div
            key={d}
            className={[
              'text-xs font-medium text-center',
              'calendar-grid-weekday',
              i === 0
                ? 'text-danger calendar-grid-weekday-sun'
                : i === 6
                  ? 'text-secondary calendar-grid-weekday-sat'
                  : 'text-fg-soft',
            ].join(' ')}
            style={{ height: 28, lineHeight: '28px' }}
          >
            {d}
          </div>
        ))}
      </div>

      {/* 본문 — 6주 × 7일 */}
      <div
        role="grid"
        aria-label={`${year}년 ${month1}월 ${ariaLabel}`}
        className="grid"
        style={{
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: 4,
        }}
      >
        {cells.map((c, idx) => (
          <CalendarGridCell
            key={`${c.ymd}-${idx}`}
            info={c}
            renderActiveCell={renderActiveCell}
          />
        ))}
      </div>
    </div>
  );
}

interface CellProps {
  info: MonthCellInfo;
  renderActiveCell: CalendarGridCellRender;
}

const CalendarGridCell = React.memo(function CalendarGridCell({
  info,
  renderActiveCell,
}: CellProps) {
  // 비활성 셀: data-slot-key 미부여 (드래그 paint 자동 스킵)
  if (!info.isActive) {
    // 다른 달 또는 이벤트 범위 밖 → muted opacity
    // excludedDates 포함 → strike-through + 다른 톤 배경
    if (info.isExcluded && info.inMonth) {
      return (
        <div
          aria-hidden="true"
          className="calendar-grid-cell calendar-grid-cell-excluded text-muted"
          style={{
            aspectRatio: '1 / 1',
            minHeight: 44,
            borderRadius: 6,
            background: 'var(--color-surface-sunken)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'flex-end',
            padding: '4px 6px',
          }}
        >
          <span
            className="text-xs font-medium"
            style={{ textDecoration: 'line-through' }}
          >
            {info.day}
          </span>
        </div>
      );
    }
    // 다른 달 OR 같은 월이지만 이벤트 범위 밖
    return (
      <div
        aria-hidden="true"
        className="calendar-grid-cell calendar-grid-cell-muted"
        style={{
          aspectRatio: '1 / 1',
          minHeight: 44,
          borderRadius: 6,
          opacity: 0.35,
          background: 'transparent',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'flex-end',
          padding: '4px 6px',
        }}
      >
        <span className="text-xs font-medium text-muted">{info.day}</span>
      </div>
    );
  }

  // 활성 셀
  const slotKey = `${info.ymd}@00`;
  const r = renderActiveCell({
    date: info.ymd,
    day: info.day,
    dow: info.dow,
    slotKey,
  });

  const cellStyle: React.CSSProperties = {
    aspectRatio: '1 / 1',
    minHeight: 44,
    borderRadius: 6,
    position: 'relative',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
    padding: '4px 6px',
    ...(r.inlineBg ? { background: r.inlineBg } : {}),
    ...r.extraStyle,
  };

  const className = [
    'calendar-grid-cell',
    'border border-border transition-colors duration-150',
    !r.inlineBg && r.bgClass ? r.bgClass : '',
    r.extraClass ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  const dayNumber = (
    <span
      className={['text-xs font-semibold', r.dayNumberClass ?? 'text-fg'].join(' ')}
      style={{ position: 'relative', zIndex: 1, pointerEvents: 'none' }}
    >
      {info.day}
    </span>
  );

  const inner = (
    <>
      {dayNumber}
      {r.overlay}
    </>
  );

  if (r.onClick || r.onMouseEnter) {
    return (
      <button
        type="button"
        data-slot-key={slotKey}
        aria-label={r.ariaLabel}
        aria-pressed={r.ariaPressed}
        aria-describedby={r.ariaDescribedBy}
        onClick={(e) => r.onClick?.(e.currentTarget)}
        onMouseEnter={(e) => r.onMouseEnter?.(e.currentTarget)}
        onMouseLeave={() => r.onMouseLeave?.()}
        onFocus={(e) => r.onFocus?.(e.currentTarget)}
        onBlur={() => r.onBlur?.()}
        className={className + ' timegrid-cell'}
        style={cellStyle}
      >
        {inner}
      </button>
    );
  }

  // TimeGrid 드래그 셀 — div 로 충분 (드래그는 컨테이너 단일 핸들러)
  return (
    <div
      role="button"
      tabIndex={0}
      data-slot-key={slotKey}
      aria-label={r.ariaLabel}
      aria-pressed={r.ariaPressed}
      className={className + ' timegrid-cell'}
      style={cellStyle}
    >
      {inner}
    </div>
  );
});

export default CalendarGrid;
