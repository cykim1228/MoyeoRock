'use client';
import * as React from 'react';
import { Calendar } from './Calendar';

/**
 * DatePickerField — 입력 필드 외관 + 인라인 캘린더 collapsible (§35)
 */
export interface DatePickerFieldProps {
  label: string;
  /** YYYY-MM-DD 또는 빈 문자열 */
  value: string;
  /** YYYY-MM-DD */
  onChange: (v: string) => void;
  placeholder?: string;
  /** 비활성 시 보여줄 헬퍼 */
  helper?: string | null;
  error?: string | null;
  disabled?: boolean;
  /** Calendar 에 그대로 위임 */
  minDate?: string;
  rangeStart?: string | null;
  rangeEnd?: string | null;
  /** 캘린더 동시 표시 모드 — true면 항상 펼쳐진 상태 (데스크탑) */
  alwaysOpen?: boolean;
}

export function DatePickerField({
  label,
  value,
  onChange,
  placeholder,
  helper,
  error,
  disabled = false,
  minDate,
  rangeStart,
  rangeEnd,
  alwaysOpen = false,
}: DatePickerFieldProps) {
  const reactId = React.useId();
  const fieldId = `dpf-${reactId}`;
  const calendarId = `dpf-cal-${reactId}`;
  const [openInternal, setOpenInternal] = React.useState(false);
  const open = alwaysOpen || openInternal;

  const display = value || placeholder || label;
  const isEmpty = !value;

  const onClickField = () => {
    if (disabled) return;
    if (alwaysOpen) return;
    setOpenInternal((v) => !v);
  };

  const onPick = (v: string) => {
    onChange(v);
    if (!alwaysOpen) {
      // 모바일 인라인 모드: 선택하면 자동 접힘
      setOpenInternal(false);
    }
  };

  return (
    <div className="flex flex-col" style={{ gap: '8px' }}>
      <label
        htmlFor={fieldId}
        className="text-sm font-semibold text-fg"
      >
        {label}
      </label>
      <button
        id={fieldId}
        type="button"
        role="combobox"
        aria-haspopup="grid"
        aria-expanded={open}
        aria-controls={calendarId}
        aria-disabled={disabled}
        disabled={disabled}
        onClick={onClickField}
        className={[
          'h-12 px-4 py-3 rounded-md text-base text-left',
          'border shadow-xs transition-colors',
          'inline-flex items-center justify-between gap-2',
          disabled
            ? 'bg-surface-sunken text-muted cursor-not-allowed border-border'
            : open
              ? 'bg-surface text-fg border-primary'
              : error
                ? 'bg-surface text-fg border-danger'
                : 'bg-surface text-fg border-border hover:border-border-strong focus:border-secondary',
        ].join(' ')}
      >
        <span className={isEmpty ? 'text-muted' : 'text-fg'}>
          {display}
        </span>
        <span
          aria-hidden
          className="text-fg-soft inline-flex items-center justify-center transition-transform"
          style={{
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            transitionDuration: 'var(--duration-fast)',
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 9L12 15L18 9" />
          </svg>
        </span>
      </button>

      {(helper || error) && (
        <p
          className={[
            'text-sm',
            error ? 'text-danger' : 'text-fg-soft',
          ].join(' ')}
        >
          {error || helper}
        </p>
      )}

      {open && !disabled && (
        <div id={calendarId} style={{ marginTop: '4px' }}>
          <Calendar
            value={value || null}
            onChange={onPick}
            minDate={minDate}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            label={label}
          />
        </div>
      )}
    </div>
  );
}

export default DatePickerField;
