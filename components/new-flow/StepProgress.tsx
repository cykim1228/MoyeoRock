'use client';
import * as React from 'react';

interface StepProgressProps {
  current: number; // 1~5
  total?: number;
}

export function StepProgress({ current, total = 5 }: StepProgressProps) {
  const cells = Array.from({ length: total }, (_, i) => i + 1);
  return (
    <div
      className="w-full px-4 py-3"
      role="progressbar"
      aria-valuenow={current}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-label="이벤트 만들기 진행도"
    >
      <p className="text-xs font-semibold text-fg-soft mb-2">
        Step {current} / {total}
      </p>
      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${total}, 1fr)` }}
      >
        {cells.map((n) => {
          const state =
            n < current ? 'done' : n === current ? 'current' : 'todo';
          const cls =
            state === 'done'
              ? 'bg-primary'
              : state === 'current'
                ? 'bg-primary-soft border border-primary'
                : 'bg-surface-sunken border border-border';
          return (
            <span
              key={n}
              aria-hidden
              className={[
                'h-1.5 rounded-full transition-colors',
                cls,
              ].join(' ')}
              style={{ transitionDuration: '200ms' }}
            />
          );
        })}
      </div>
    </div>
  );
}

export default StepProgress;
