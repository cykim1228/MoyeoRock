'use client';
import * as React from 'react';

interface BottomActionsProps {
  step: number;
  canProceed: boolean;
  submitting?: boolean;
  onPrev: () => void;
  onNext: () => void;
}

export function BottomActions({
  step,
  canProceed,
  submitting = false,
  onPrev,
  onNext,
}: BottomActionsProps) {
  const prevLabel = step === 1 ? '홈으로' : '이전';
  const isLast = step === 5;
  const nextLabel = isLast
    ? submitting
      ? '만드는 중...'
      : '약속 만들기'
    : '다음 →';
  const nextDisabled = !canProceed || submitting;
  const prevDisabled = submitting;

  return (
    <div
      className="sticky bottom-0 z-10 border-t border-border bg-bg/95 backdrop-blur"
      style={{
        boxShadow: 'var(--shadow-md)',
        paddingTop: '12px',
        paddingLeft: '16px',
        paddingRight: '16px',
        paddingBottom: 'calc(12px + env(safe-area-inset-bottom))',
      }}
    >
      <div
        className="mx-auto flex items-center gap-3"
        style={{ maxWidth: '480px' }}
      >
        {/* 좌측 — Outline (이전 / 홈으로) */}
        <button
          type="button"
          onClick={onPrev}
          disabled={prevDisabled}
          aria-disabled={prevDisabled}
          aria-label={
            step === 1 ? '홈으로 돌아가기' : '이전 단계로 돌아가기'
          }
          className={[
            'inline-flex items-center justify-center rounded-md',
            'border-[1.5px] border-border bg-transparent text-fg',
            'text-sm font-medium transition-colors',
            'hover:bg-surface-sunken hover:border-border-strong',
            prevDisabled ? 'opacity-50 cursor-not-allowed' : '',
          ].join(' ')}
          style={{
            flex: '1 1 0',
            height: '48px',
            paddingLeft: '20px',
            paddingRight: '20px',
            paddingTop: '12px',
            paddingBottom: '12px',
            letterSpacing: '-0.01em',
          }}
        >
          {prevLabel}
        </button>

        {/* 우측 — Primary 풀 (다음 / 약속 만들기) */}
        <button
          type="button"
          onClick={onNext}
          disabled={nextDisabled}
          aria-disabled={nextDisabled}
          aria-busy={submitting}
          className={[
            'inline-flex items-center justify-center gap-2 rounded-md',
            'bg-primary text-white shadow-sm transition-colors',
            'text-sm',
            isLast ? 'font-bold' : 'font-medium',
            isLast ? 'shadow-md' : '',
            nextDisabled
              ? 'opacity-50 cursor-not-allowed'
              : 'hover:bg-primary-hover active:bg-primary-pressed',
          ].join(' ')}
          style={{
            flex: '2 1 0',
            height: '48px',
            paddingLeft: '20px',
            paddingRight: '20px',
            paddingTop: '12px',
            paddingBottom: '12px',
            letterSpacing: '-0.01em',
          }}
        >
          {submitting && (
            <span
              aria-hidden
              className="inline-block h-3 w-3 rounded-full border-2 border-current border-t-transparent animate-spin"
            />
          )}
          {nextLabel}
        </button>
      </div>
    </div>
  );
}

export default BottomActions;
