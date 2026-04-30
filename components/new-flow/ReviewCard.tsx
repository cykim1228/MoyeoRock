'use client';
import * as React from 'react';

export interface ReviewCardItem {
  key: string;
  label: string;
  value: string;
  hint?: string;
  onEdit: () => void;
  editAriaLabel: string;
}

interface ReviewCardProps {
  title?: string;
  items: ReviewCardItem[];
  /** 제출 중에는 클릭 차단 + opacity */
  disabled?: boolean;
}

export function ReviewCard({
  title = '이렇게 만들어집니다',
  items,
  disabled = false,
}: ReviewCardProps) {
  return (
    <div
      className={[
        'bg-surface rounded-[20px] border border-border shadow-sm p-5 mb-6',
        disabled ? 'opacity-60 pointer-events-none' : '',
      ].join(' ')}
    >
      <h3 className="text-lg font-bold text-fg mb-4">{title}</h3>
      <ul className="flex flex-col">
        {items.map((it, idx) => (
          <li
            key={it.key}
            className={[
              'flex items-start gap-2 py-3',
              idx !== items.length - 1 ? 'border-b border-border' : '',
            ].join(' ')}
          >
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-muted">{it.label}</p>
              <p
                className="mt-1 text-base text-fg break-keep"
                style={{ overflowWrap: 'anywhere' }}
              >
                {it.value}
              </p>
              {it.hint && (
                <p className="mt-1 text-xs text-fg-soft">{it.hint}</p>
              )}
            </div>
            <button
              type="button"
              onClick={it.onEdit}
              aria-label={it.editAriaLabel}
              className="shrink-0 px-3 py-2 rounded-md text-sm font-semibold text-secondary hover:bg-secondary-soft hover:text-secondary-hover transition-colors"
            >
              수정
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default ReviewCard;
