'use client';
import * as React from 'react';
import { DateRangePicker } from '@/components/DateRangePicker';
import { todayLocalISODate } from '@/components/Calendar';
import { StepLayout } from './StepLayout';
import { activeDates, expandDateRange } from '@/lib/dates';
import { MAX_RANGE_DAYS } from '@/lib/validation';

interface Step2DatesProps {
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  onChange: (next: {
    dateStart: string;
    dateEnd: string;
    excludedDates: string[];
  }) => void;
  showError: boolean;
}

export function Step2Dates({
  dateStart,
  dateEnd,
  excludedDates,
  onChange,
  showError,
}: Step2DatesProps) {
  const today = React.useMemo(() => todayLocalISODate(), []);
  const all = expandDateRange(dateStart, dateEnd);
  const active = activeDates(dateStart, dateEnd, excludedDates);
  const filled = !!dateStart && !!dateEnd;
  const reverse = filled && dateStart > dateEnd;
  const overLimit = all.length > MAX_RANGE_DAYS;
  const noActive = filled && !reverse && !overLimit && active.length < 1;
  const beforeToday = !!dateStart && dateStart < today;

  const error =
    showError && !filled
      ? '시작일과 종료일을 골라주세요'
      : showError && beforeToday
        ? '시작일은 오늘 이후로 골라주세요'
        : showError && filled
          ? reverse
            ? '종료일은 시작일과 같거나 이후여야 해요'
            : overLimit
              ? `최대 ${MAX_RANGE_DAYS}일까지 선택할 수 있어요`
              : noActive
                ? '최소 1일은 남겨두세요'
                : null
          : null;

  return (
    <StepLayout
      headline="언제쯤 가능해요?"
      description="가능한 날짜의 시작과 끝을 골라주세요. 사이 날짜에서 빼고 싶은 날은 살짝 눌러 빼면 돼요."
      error={error}
    >
      <DateRangePicker
        dateStart={dateStart}
        dateEnd={dateEnd}
        excludedDates={excludedDates}
        onChange={onChange}
      />
      {filled && !reverse && !overLimit && (
        <p className="text-sm text-fg-soft">
          총 {active.length}일 가능
        </p>
      )}
    </StepLayout>
  );
}

export default Step2Dates;
