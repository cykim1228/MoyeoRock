'use client';
import * as React from 'react';
import { Chip } from './Chip';
import { DatePickerField } from './DatePickerField';
import { todayLocalISODate } from './Calendar';
import { useToast } from './Toast';
import { expandDateRange, formatDateLabel } from '@/lib/dates';
import { MAX_RANGE_DAYS } from '@/lib/validation';

interface DateRangePickerProps {
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  onChange: (next: {
    dateStart: string;
    dateEnd: string;
    excludedDates: string[];
  }) => void;
  /** 외부에서 검증 결과로 보여주는 에러 (날짜 범위/한도) */
  error?: string | null;
}

export function DateRangePicker({
  dateStart,
  dateEnd,
  excludedDates,
  onChange,
  error,
}: DateRangePickerProps) {
  const toast = useToast();
  const today = React.useMemo(() => todayLocalISODate(), []);

  const allDates = React.useMemo(
    () => expandDateRange(dateStart, dateEnd),
    [dateStart, dateEnd],
  );
  const overLimit = allDates.length > MAX_RANGE_DAYS;
  const reverseError = !!(dateStart && dateEnd && dateStart > dateEnd);

  // 시작일 변경: 종료일이 새 시작일보다 작으면 자동 클램프 + 토스트
  const handleStart = (v: string) => {
    let nextEnd = dateEnd;
    let clamped = false;
    if (dateEnd && v && v > dateEnd) {
      nextEnd = v;
      clamped = true;
    }
    const inRange = expandDateRange(v, nextEnd);
    const allow = new Set(inRange);
    const cleaned = excludedDates.filter((d) => allow.has(d));
    onChange({ dateStart: v, dateEnd: nextEnd, excludedDates: cleaned });
    if (clamped) {
      toast.show('종료일을 시작일에 맞춰 옮겼어요', 'info');
    }
  };

  const handleEnd = (v: string) => {
    const inRange = expandDateRange(dateStart, v);
    const allow = new Set(inRange);
    const cleaned = excludedDates.filter((d) => allow.has(d));
    onChange({ dateStart, dateEnd: v, excludedDates: cleaned });
  };

  const excludedSet = React.useMemo(
    () => new Set(excludedDates),
    [excludedDates],
  );
  const includedCount = allDates.length - excludedSet.size;

  const toggleDate = (d: string) => {
    const isExcluded = excludedSet.has(d);
    if (isExcluded) {
      onChange({
        dateStart,
        dateEnd,
        excludedDates: excludedDates.filter((x) => x !== d),
      });
    } else {
      if (includedCount <= 1) {
        toast.show('최소 1일은 남겨두세요', 'info');
        return;
      }
      onChange({
        dateStart,
        dateEnd,
        excludedDates: [...excludedDates, d],
      });
    }
  };

  // 종료일 minDate = dateStart (있으면) 또는 today
  const endMinDate = dateStart || today;
  // 종료일 필드 비활성: 시작일 미선택 시
  const endDisabled = !dateStart;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4">
        <DatePickerField
          label="시작일"
          value={dateStart}
          onChange={handleStart}
          placeholder="시작일"
          minDate={today}
          rangeStart={dateStart || null}
          rangeEnd={dateEnd || null}
        />
        <DatePickerField
          label="종료일"
          value={dateEnd}
          onChange={handleEnd}
          placeholder="종료일"
          minDate={endMinDate}
          disabled={endDisabled}
          helper={endDisabled ? '시작일을 먼저 골라주세요' : undefined}
          error={reverseError ? '종료일은 시작일과 같거나 이후여야 해요' : null}
          rangeStart={dateStart || null}
          rangeEnd={dateEnd || null}
        />
      </div>

      {dateStart && dateEnd && !reverseError && (
        <>
          {overLimit ? (
            <div className="rounded-md p-4 bg-danger-soft text-danger text-sm font-semibold">
              최대 {MAX_RANGE_DAYS}일까지 선택할 수 있어요 (현재 {allDates.length}일)
            </div>
          ) : (
            <>
              <p className="text-sm text-fg-soft">
                포함된 날짜를 탭하면 제외할 수 있어요. ({includedCount}일 포함)
              </p>
              <div
                className="grid gap-2"
                style={{
                  gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))',
                }}
              >
                {allDates.map((d) => (
                  <Chip
                    key={d}
                    excluded={excludedSet.has(d)}
                    onClick={() => toggleDate(d)}
                  >
                    {formatDateLabel(d)}
                  </Chip>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {error && (
        <p className="text-sm text-danger">{error}</p>
      )}
    </div>
  );
}

export default DateRangePicker;
