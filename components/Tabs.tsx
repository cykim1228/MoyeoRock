'use client';
import * as React from 'react';

export interface TabItem<T extends string = string> {
  value: T;
  label: React.ReactNode;
}

interface TabsProps<T extends string> {
  value: T;
  onChange: (v: T) => void;
  items: TabItem<T>[];
  variant?: 'segmented' | 'pill';
  /** pill 변형에서만: 활성 색 톤 */
  pillTone?: 'primary' | 'danger';
  className?: string;
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
  variant = 'segmented',
  pillTone = 'primary',
  className = '',
}: TabsProps<T>) {
  if (variant === 'pill') {
    const activeBg = pillTone === 'danger' ? 'bg-danger' : 'bg-primary';
    return (
      <div
        role="tablist"
        className={[
          'inline-flex p-1 rounded-full bg-surface-sunken',
          className,
        ].join(' ')}
      >
        {items.map((it) => {
          const active = it.value === value;
          return (
            <button
              key={it.value}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => onChange(it.value)}
              className={[
                'px-4 py-2 rounded-full text-sm font-semibold min-h-9 transition-colors duration-200',
                active
                  ? `${activeBg} ${pillTone === 'danger' ? 'text-surface' : 'text-on-primary'}`
                  : 'text-fg-soft hover:bg-surface hover:text-fg',
              ].join(' ')}
            >
              {it.label}
            </button>
          );
        })}
      </div>
    );
  }

  // segmented (가로 큰 탭)
  return (
    <div
      role="tablist"
      className={['flex border-b border-border', className].join(' ')}
    >
      {items.map((it) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onChange(it.value)}
            className={[
              'flex-1 h-12 text-base font-semibold transition-colors duration-200',
              'border-b-2 -mb-px',
              active
                ? 'text-fg border-secondary'
                : 'text-muted border-transparent hover:bg-secondary-soft hover:text-secondary',
            ].join(' ')}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
