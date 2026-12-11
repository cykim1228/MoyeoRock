'use client';
import * as React from 'react';
import { StepLayout } from './StepLayout';
import { SlugInput } from './SlugInput';
import { SLUG_REGEX } from '@/lib/validation';

export type SlugMode = 'auto' | 'custom';

interface Step4LinkProps {
  slugMode: SlugMode;
  slug: string;
  setSlugMode: (m: SlugMode) => void;
  setSlug: (v: string) => void;
  showError: boolean;
  /** 서버 409 등 외부 에러 (있으면 우선 표시) */
  externalError?: string | null;
}

export function Step4Link({
  slugMode,
  slug,
  setSlugMode,
  setSlug,
  showError,
  externalError,
}: Step4LinkProps) {
  const slugTrim = slug.trim();
  const customValid = slugMode !== 'custom' || SLUG_REGEX.test(slugTrim);
  const slugError =
    externalError ??
    (showError && slugMode === 'custom'
      ? slugTrim.length === 0
        ? '링크 이름을 적어주세요'
        : !SLUG_REGEX.test(slugTrim)
          ? '영문, 숫자, 하이픈, 밑줄만 사용해 3~32자로 적어주세요'
          : null
      : null);

  return (
    <StepLayout
      headline="어떤 링크로 부를까요?"
      description="친구들에게 보낼 링크의 마지막 부분을 정할 수 있어요."
    >
      <div role="radiogroup" aria-label="링크 모드" className="flex flex-col gap-3">
        <RadioOption
          checked={slugMode === 'auto'}
          onSelect={() => setSlugMode('auto')}
          label="자동으로 만들기"
          helper="예: /e/aB3xK9z2 처럼 짧게 자동 생성돼요"
        />
        <RadioOption
          checked={slugMode === 'custom'}
          onSelect={() => setSlugMode('custom')}
          label="직접 정하기"
          helper="영문/숫자/하이픈(-)/밑줄(_), 3~32자"
        >
          <div className="mt-3">
            <SlugInput
              value={slug}
              onChange={setSlug}
              disabled={slugMode !== 'custom'}
              hasError={!!slugError}
              ariaLabel="링크 이름"
            />
            {slugError && (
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
                <span>{slugError}</span>
              </p>
            )}
            {!slugError && customValid && slugTrim.length > 0 && (
              <p className="mt-2 text-xs text-fg-soft" style={{ overflowWrap: 'anywhere' }}>
                미리보기: <span className="font-mono text-fg">zzanzzan.vercel.app/moyeorock/e/{slugTrim}</span>
              </p>
            )}
          </div>
        </RadioOption>
      </div>
    </StepLayout>
  );
}

interface RadioOptionProps {
  checked: boolean;
  onSelect: () => void;
  label: string;
  helper: string;
  children?: React.ReactNode;
}

function RadioOption({ checked, onSelect, label, helper, children }: RadioOptionProps) {
  return (
    <label
      className={[
        'block cursor-pointer rounded-md p-4 transition-colors',
        checked
          ? 'border-2 border-primary bg-primary-soft/30'
          : 'border border-border hover:border-border-strong bg-surface',
      ].join(' ')}
      style={
        checked
          ? { background: 'color-mix(in srgb, var(--color-primary-soft) 30%, var(--color-surface))' }
          : undefined
      }
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={[
            'mt-0.5 inline-flex shrink-0 items-center justify-center w-5 h-5 rounded-full border-2',
            checked ? 'border-primary bg-primary' : 'border-border bg-surface',
          ].join(' ')}
        >
          {checked && (
            <span className="block w-2 h-2 rounded-full bg-on-primary" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <input
            type="radio"
            checked={checked}
            onChange={onSelect}
            className="sr-only"
            aria-label={label}
          />
          <p className="text-base font-semibold text-fg">{label}</p>
          <p className="mt-1 text-sm text-fg-soft">{helper}</p>
          {children}
        </div>
      </div>
    </label>
  );
}

export default Step4Link;
