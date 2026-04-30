'use client';
import * as React from 'react';

interface TimeRangePickerProps {
  timeStart: number;
  timeEnd: number;
  onChange: (next: { timeStart: number; timeEnd: number }) => void;
}

export function TimeRangePicker({ timeStart, timeEnd, onChange }: TimeRangePickerProps) {
  const startOptions = React.useMemo(
    () => Array.from({ length: 24 }, (_, i) => i), // 0~23
    [],
  );
  const endOptions = React.useMemo(
    () => Array.from({ length: 24 }, (_, i) => i + 1), // 1~24
    [],
  );

  const valid = timeStart < timeEnd;
  const totalHours = valid ? timeEnd - timeStart : 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <select
          aria-label="시작 시간"
          value={timeStart}
          onChange={(e) => onChange({ timeStart: Number(e.target.value), timeEnd })}
          className="h-12 px-4 rounded-md bg-surface text-base text-fg border border-border hover:border-border-strong focus:border-secondary shadow-xs flex-1"
        >
          {startOptions.map((h) => (
            <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
          ))}
        </select>
        <span className="text-fg-soft text-base font-semibold">~</span>
        <select
          aria-label="종료 시간"
          value={timeEnd}
          onChange={(e) => onChange({ timeStart, timeEnd: Number(e.target.value) })}
          className="h-12 px-4 rounded-md bg-surface text-base text-fg border border-border hover:border-border-strong focus:border-secondary shadow-xs flex-1"
        >
          {endOptions.map((h) => (
            <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
          ))}
        </select>
      </div>
      {valid ? (
        <div className="self-start px-3 py-2 rounded-md bg-secondary-soft text-secondary text-sm font-semibold">
          총 {totalHours}시간 / 일
        </div>
      ) : (
        <p className="text-sm text-danger">종료 시간은 시작 시간보다 늦어야 해요</p>
      )}
    </div>
  );
}

export default TimeRangePicker;
