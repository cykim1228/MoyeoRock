'use client';
import * as React from 'react';
import type { ResponseMode } from '@/lib/types';

// 호환 — 기존 import 경로(`@/components/ModeSelector`에서 type 가져오기) 보존.
export type { ResponseMode };

interface ModeSelectorProps {
  value: ResponseMode | null;
  onChange: (m: ResponseMode) => void;
}

interface ModeCardProps {
  mode: ResponseMode;
  selected: boolean;
  onSelect: (m: ResponseMode) => void;
}

function ModeCard({ mode, selected, onSelect }: ModeCardProps) {
  const isAvailable = mode === 'available';
  const title = isAvailable ? '가능한 시간을 표시할게요' : '안 되는 시간을 표시할게요';
  const desc = isAvailable
    ? '내가 시간 가능한 셀을 직접 체크. 체크 안 한 칸은 자동 불가 처리돼요.'
    : '안 되는 시간만 체크. 체크 안 한 칸은 자동 가능 처리돼요.';

  return (
    <div
      role="radio"
      aria-checked={selected}
      tabIndex={selected ? 0 : -1}
      onClick={() => onSelect(mode)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(mode);
        }
      }}
      className="relative cursor-pointer rounded-[20px] bg-surface shadow-sm transition-colors"
      style={{
        padding: 20,
        minHeight: 132,
        border: selected
          ? '2px solid var(--color-primary)'
          : '1px solid var(--color-border)',
        background: selected ? 'var(--color-primary-soft)' : 'var(--color-surface)',
      }}
    >
      {/* 우상단 라디오/체크 */}
      <span
        aria-hidden
        className="absolute"
        style={{ top: 16, right: 16, width: 20, height: 20 }}
      >
        {selected ? (
          <span
            className="inline-flex items-center justify-center rounded-full"
            style={{
              width: 20,
              height: 20,
              background: 'var(--color-primary)',
              color: 'var(--color-on-primary)',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path
                d="M2 6L5 9L10 3"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        ) : (
          <span
            className="inline-block rounded-full"
            style={{
              width: 20,
              height: 20,
              border: '1px solid var(--color-border-strong)',
              background: 'transparent',
            }}
          />
        )}
      </span>

      {/* 좌상단 아이콘 */}
      <div
        className="inline-flex items-center justify-center rounded-full"
        style={{
          width: 36,
          height: 36,
          background: isAvailable
            ? 'var(--color-primary-soft)'
            : 'var(--color-secondary-soft)',
          color: isAvailable
            ? 'var(--color-primary)'
            : 'var(--color-secondary)',
        }}
      >
        {isAvailable ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M5 12.5L10 17L19 7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M6 6L18 18M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>

      <h3 className="text-base font-bold text-fg" style={{ marginTop: 12 }}>
        {title}
      </h3>
      <p className="text-sm text-fg-soft" style={{ marginTop: 4 }}>
        {desc}
      </p>
    </div>
  );
}

export function ModeSelector({ value, onChange }: ModeSelectorProps) {
  const headlineId = React.useId();
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 id={headlineId} className="text-2xl font-bold text-fg">
          어떻게 표시할까요?
        </h2>
        <p className="text-sm text-muted mt-1">
          한 가지만 골라서 편하게 표시하면 돼요. 다른 사람들이 다른 방식으로 응답해도 함께 합쳐져 보여요.
        </p>
      </div>

      <div
        role="radiogroup"
        aria-labelledby={headlineId}
        className="flex flex-col md:flex-row gap-3 md:gap-4"
      >
        <div className="flex-1">
          <ModeCard
            mode="available"
            selected={value === 'available'}
            onSelect={onChange}
          />
        </div>
        <div className="flex-1">
          <ModeCard
            mode="unavailable"
            selected={value === 'unavailable'}
            onSelect={onChange}
          />
        </div>
      </div>
    </section>
  );
}

export default ModeSelector;
