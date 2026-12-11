'use client';
import * as React from 'react';
import { TimeRangePicker } from '@/components/TimeRangePicker';
import { StepLayout } from './StepLayout';
import type { Granularity } from '@/lib/types';

interface Step3TimesProps {
  granularity: Granularity;
  timeStart: number;
  timeEnd: number;
  onChange: (next: {
    granularity: Granularity;
    timeStart: number;
    timeEnd: number;
  }) => void;
  showError: boolean;
}

interface ToggleOption {
  value: Granularity;
  label: string;
  desc: string;
}

const OPTIONS: ToggleOption[] = [
  {
    value: 'hour',
    label: '시간대도 정하기',
    desc: '하루 중 몇 시쯤 만날지까지 정할게요',
  },
  {
    value: 'date',
    label: '날짜만 정하기',
    desc: '시간은 나중에. 날짜 가능 여부만 모을게요',
  },
];

export function Step3Times({
  granularity,
  timeStart,
  timeEnd,
  onChange,
  showError,
}: Step3TimesProps) {
  const isDate = granularity === 'date';
  const valid = isDate || timeStart < timeEnd;
  const error =
    showError && !valid
      ? '종료 시간은 시작 시간보다 늦어야 해요'
      : null;

  const handleSelect = (next: Granularity) => {
    if (next === granularity) return;
    if (next === 'date') {
      // 'date' 모드 진입 시 시간 0/24로 강제 (집계/슬롯키 통일을 위해)
      onChange({ granularity: 'date', timeStart: 0, timeEnd: 24 });
    } else {
      // 'hour' 모드 복귀 시 직전 값이 0/24면 합리적 기본(18~22)로 복원
      const restoredStart = timeStart === 0 && timeEnd === 24 ? 18 : timeStart;
      const restoredEnd = timeStart === 0 && timeEnd === 24 ? 22 : timeEnd;
      onChange({
        granularity: 'hour',
        timeStart: restoredStart,
        timeEnd: restoredEnd,
      });
    }
  };

  return (
    <StepLayout
      headline={isDate ? '날짜만 정할까요?' : '하루 중 몇 시쯤?'}
      description={
        isDate
          ? '시간은 나중에 정하고 날짜만 모아볼게요.'
          : '응답자가 1시간 단위로 가능 시간을 표시할 수 있어요.'
      }
      error={error}
    >
      {/* granularity 토글 (세그먼트 컨트롤) */}
      <div
        role="radiogroup"
        aria-label="시간 단위 선택"
        className="flex flex-col sm:flex-row gap-2"
      >
        {OPTIONS.map((opt) => {
          const selected = granularity === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => handleSelect(opt.value)}
              className="flex-1 text-left rounded-[16px] p-4 transition-colors"
              style={{
                border: selected
                  ? '2px solid var(--color-primary)'
                  : '1px solid var(--color-border)',
                background: selected
                  ? 'var(--color-primary-soft)'
                  : 'var(--color-surface)',
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="inline-flex items-center justify-center rounded-full shrink-0"
                  style={{
                    width: 18,
                    height: 18,
                    border: selected
                      ? 'none'
                      : '1px solid var(--color-border-strong)',
                    background: selected
                      ? 'var(--color-primary)'
                      : 'transparent',
                    color: 'var(--color-on-primary)',
                  }}
                >
                  {selected && (
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                      <path
                        d="M2 6L5 9L10 3"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </span>
                <span className="text-base font-bold text-fg">{opt.label}</span>
              </div>
              <p className="text-xs text-fg-soft mt-1.5 ml-[26px]">{opt.desc}</p>
            </button>
          );
        })}
      </div>

      {/* 시간 입력 (hour 모드에서만 노출) */}
      {!isDate && (
        <>
          <TimeRangePicker
            timeStart={timeStart}
            timeEnd={timeEnd}
            onChange={(next) =>
              onChange({ granularity: 'hour', ...next })
            }
          />
          {valid && (
            <div className="self-start px-3 py-2 rounded-md bg-secondary-soft text-secondary text-sm font-semibold">
              매일 {timeStart}시부터 {timeEnd}시까지
            </div>
          )}
        </>
      )}

      {isDate && (
        <div className="self-start px-3 py-2 rounded-md bg-secondary-soft text-secondary text-sm font-semibold">
          날짜만 — 응답자는 가능한 날짜를 고르면 돼요
        </div>
      )}
    </StepLayout>
  );
}

export default Step3Times;
