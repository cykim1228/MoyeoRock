'use client';
import * as React from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-solid';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    'bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-pressed disabled:bg-border disabled:text-muted',
  secondary:
    'bg-neutral text-fg hover:bg-neutral-hover active:bg-neutral-hover disabled:text-muted',
  ghost:
    'bg-transparent text-fg hover:bg-neutral active:bg-neutral-hover disabled:text-muted',
  danger:
    'bg-surface text-danger hover:bg-danger-soft active:bg-danger active:text-surface',
  'danger-solid':
    'bg-danger text-surface hover:bg-danger active:bg-danger',
};

export function Button({
  variant = 'primary',
  loading = false,
  fullWidth = false,
  className = '',
  disabled,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-pill text-base font-semibold',
        'transition-colors duration-200 ease-[cubic-bezier(0.2,0.7,0.2,1)]',
        'h-12 md:h-11 px-5 py-3 min-h-11',
        fullWidth ? 'w-full' : '',
        'disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        className,
      ].join(' ')}
      {...rest}
    >
      {loading && (
        <span
          aria-hidden
          className="inline-block h-3 w-3 rounded-full border-2 border-current border-t-transparent animate-spin"
        />
      )}
      {children}
    </button>
  );
}

export default Button;
