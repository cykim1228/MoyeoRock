import * as React from 'react';

interface MetaChipProps {
  icon: React.ReactNode;
  children: React.ReactNode;
  tone?: 'default' | 'muted';
}

/**
 * §38 MetaChip — `/e/[slug]` 헤더 메타정보용 읽기 전용 칩
 * 좌측 14px 아이콘 + 텍스트, surface-sunken bg + 1px border + radius-pill
 */
export function MetaChip({ icon, children, tone = 'default' }: MetaChipProps) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-sunken px-3"
      style={{
        paddingTop: 6,
        paddingBottom: 6,
        fontSize: 14,
        fontWeight: 500,
        lineHeight: 1.3,
        whiteSpace: 'nowrap',
        color: tone === 'muted' ? 'var(--color-fg-soft)' : 'var(--color-fg)',
      }}
    >
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center"
        style={{
          width: 14,
          height: 14,
          color: 'var(--color-fg-soft)',
          flexShrink: 0,
        }}
      >
        {icon}
      </span>
      <span>{children}</span>
    </span>
  );
}

/* ---------- 14px inline SVG icons (stroke = currentColor) ---------- */

export function CalendarIcon() {
  return (
    <svg viewBox="0 0 14 14" width={14} height={14} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="10" height="9" rx="1.5" />
      <path d="M2 6h10" />
      <path d="M5 1.5v2" />
      <path d="M9 1.5v2" />
    </svg>
  );
}

export function ClockIcon() {
  return (
    <svg viewBox="0 0 14 14" width={14} height={14} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="7" cy="7" r="5.25" />
      <path d="M7 4v3l2 1.5" />
    </svg>
  );
}

export function MinusIcon() {
  return (
    <svg viewBox="0 0 14 14" width={14} height={14} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7h8" />
    </svg>
  );
}

export default MetaChip;
