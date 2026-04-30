'use client';
import * as React from 'react';

interface SlugInputProps {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  hasError?: boolean;
  prefix?: string;
  inputId?: string;
  ariaLabel?: string;
}

export function SlugInput({
  value,
  onChange,
  disabled = false,
  hasError = false,
  prefix = 'moyeolock.com/e/',
  inputId,
  ariaLabel,
}: SlugInputProps) {
  const autoId = React.useId();
  const id = inputId ?? autoId;
  return (
    <div
      className={[
        'flex items-stretch h-12 rounded-md transition-colors',
        disabled ? 'bg-surface-sunken' : 'bg-surface',
        hasError
          ? 'border border-danger'
          : 'border border-border hover:border-border-strong focus-within:border-secondary',
      ].join(' ')}
      style={hasError ? undefined : undefined}
    >
      <span
        className={[
          'flex items-center pl-3 pr-2 text-sm font-mono select-none',
          disabled ? 'text-muted' : 'text-muted',
        ].join(' ')}
        aria-hidden
      >
        {prefix}
      </span>
      <span
        aria-hidden
        className="self-stretch w-px bg-border"
      />
      <input
        id={id}
        aria-label={ariaLabel ?? '링크 이름'}
        aria-invalid={hasError}
        type="text"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder="friday-dinner"
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        className={[
          'flex-1 min-w-0 pl-2 pr-3 bg-transparent text-base font-mono outline-none',
          disabled ? 'text-muted' : 'text-fg placeholder:text-muted',
        ].join(' ')}
      />
    </div>
  );
}

export default SlugInput;
