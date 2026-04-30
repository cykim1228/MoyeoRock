'use client';
import * as React from 'react';

interface StepHeaderProps {
  step: number;
  onBack: () => void;
  onClose: () => void;
}

export function StepHeader({ step, onBack, onClose }: StepHeaderProps) {
  const backLabel = step === 1 ? '홈으로 돌아가기' : '이전 단계로 돌아가기';
  return (
    <header className="border-b border-border bg-transparent">
      <div
        className="flex items-center justify-between"
        style={{ height: '48px', paddingLeft: '16px', paddingRight: '16px' }}
      >
        <button
          type="button"
          aria-label={backLabel}
          onClick={onBack}
          className="w-10 h-10 inline-flex items-center justify-center rounded-md text-fg hover:bg-surface-sunken transition-colors"
        >
          <svg
            width="24"
            height="24"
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
        <h1 className="text-sm font-medium text-muted">약속 만들기</h1>
        <button
          type="button"
          aria-label="닫고 홈으로 (작성 내용 임시 저장됨)"
          onClick={onClose}
          className="w-10 h-10 inline-flex items-center justify-center rounded-md text-fg-soft hover:bg-surface-sunken transition-colors"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M18 6L6 18M6 6L18 18" />
          </svg>
        </button>
      </div>
    </header>
  );
}

export default StepHeader;
