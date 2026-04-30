'use client';
import * as React from 'react';

interface StepLayoutProps {
  headline: string;
  description?: string;
  children: React.ReactNode;
  /** 인라인 에러 (입력 영역 아래) */
  error?: string | null;
}

export function StepLayout({
  headline,
  description,
  children,
  error,
}: StepLayoutProps) {
  return (
    <div
      className="mx-auto w-full px-4 pt-6"
      style={{
        maxWidth: '480px',
        paddingBottom: 'calc(48px + 96px + env(safe-area-inset-bottom))',
      }}
    >
      <h2
        className="text-2xl font-bold text-fg mb-2"
        style={{ letterSpacing: '-0.02em' }}
      >
        {headline}
      </h2>
      {description && (
        <p className="text-sm text-muted mb-6">{description}</p>
      )}
      <div className="flex flex-col gap-4">{children}</div>
      {error && (
        <p
          role="alert"
          aria-live="polite"
          className="mt-2 flex items-center gap-2 text-sm font-semibold text-danger"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export default StepLayout;
