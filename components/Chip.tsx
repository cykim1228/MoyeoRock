'use client';
import * as React from 'react';

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** 포함됨 = 활성 (기본) / 제외됨 = line-through */
  excluded?: boolean;
}

export function Chip({
  excluded = false,
  className = '',
  children,
  ...rest
}: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={!excluded}
      className={[
        'inline-flex items-center justify-center px-3 rounded-full text-sm font-semibold',
        'h-8 min-h-11 box-content py-[6px]',
        'transition-colors duration-200',
        excluded
          ? 'bg-surface-sunken text-muted line-through border border-border hover:border-border-strong'
          : 'bg-primary-soft text-[color:var(--color-primary-pressed)] border border-transparent hover:border-primary',
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}

export default Chip;
