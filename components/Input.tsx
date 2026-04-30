'use client';
import * as React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helper?: string;
  error?: string | null;
}

export function Input({
  label,
  helper,
  error,
  id: externalId,
  className = '',
  ...rest
}: InputProps) {
  const autoId = React.useId();
  const id = externalId ?? autoId;
  const helpId = helper || error ? `${id}-help` : undefined;

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label htmlFor={id} className="text-sm font-semibold text-fg">
          {label}
        </label>
      )}
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={helpId}
        className={[
          'h-12 px-4 py-3 rounded-md bg-surface text-base text-fg',
          'border placeholder:text-muted shadow-xs',
          'transition-colors duration-200',
          error
            ? 'border-danger focus:border-danger'
            : 'border-border hover:border-border-strong focus:border-secondary',
          className,
        ].join(' ')}
        {...rest}
      />
      {(error || helper) && (
        <p
          id={helpId}
          className={['text-sm', error ? 'text-danger' : 'text-fg-soft'].join(' ')}
        >
          {error || helper}
        </p>
      )}
    </div>
  );
}

export default Input;
