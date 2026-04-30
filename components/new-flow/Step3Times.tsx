'use client';
import * as React from 'react';
import { TimeRangePicker } from '@/components/TimeRangePicker';
import { StepLayout } from './StepLayout';

interface Step3TimesProps {
  timeStart: number;
  timeEnd: number;
  onChange: (next: { timeStart: number; timeEnd: number }) => void;
  showError: boolean;
}

export function Step3Times({
  timeStart,
  timeEnd,
  onChange,
  showError,
}: Step3TimesProps) {
  const valid = timeStart < timeEnd;
  const error =
    showError && !valid
      ? '종료 시간은 시작 시간보다 늦어야 해요'
      : null;

  return (
    <StepLayout
      headline="하루 중 몇 시쯤?"
      description="응답자가 1시간 단위로 가능 시간을 표시할 수 있어요."
      error={error}
    >
      <TimeRangePicker
        timeStart={timeStart}
        timeEnd={timeEnd}
        onChange={onChange}
      />
      {valid && (
        <div className="self-start px-3 py-2 rounded-md bg-secondary-soft text-secondary text-sm font-semibold">
          매일 {timeStart}시부터 {timeEnd}시까지
        </div>
      )}
    </StepLayout>
  );
}

export default Step3Times;
