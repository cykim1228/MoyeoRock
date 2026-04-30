import * as React from 'react';

export type WordmarkSize = 'large' | 'medium' | 'small';

interface WordmarkProps {
  size?: WordmarkSize;
  className?: string;
}

/**
 * 모여樂 워드마크 (§37)
 * - "모여" → fg
 * - "樂" → primary, 우측 30도 회전 (시각 시그니처)
 * - 별도 SVG 마크 없음. 이름 자체가 시각 아이덴티티.
 */
export function Wordmark({ size = 'medium', className = '' }: WordmarkProps) {
  const sizeStyle: React.CSSProperties = (() => {
    switch (size) {
      case 'large':
        return {
          // mobile 56px → md+ 72px
          fontSize: 'clamp(56px, 9vw, 72px)',
          fontWeight: 800,
          lineHeight: 1.0,
          letterSpacing: '-0.02em',
        };
      case 'small':
        return {
          fontSize: 14,
          fontWeight: 500,
          lineHeight: 1.4,
          letterSpacing: '-0.01em',
        };
      case 'medium':
      default:
        return {
          fontSize: 18,
          fontWeight: 700,
          lineHeight: 1.2,
          letterSpacing: '-0.01em',
        };
    }
  })();

  return (
    <span
      aria-label="모여락"
      className={`inline-flex items-baseline ${className}`}
      style={{
        fontFamily: 'var(--font-display)',
        ...sizeStyle,
      }}
    >
      <span style={{ color: 'var(--color-fg)' }}>모여</span>
      <span
        aria-hidden="true"
        style={{
          color: 'var(--color-primary)',
          display: 'inline-block',
          transform: 'rotate(30deg)',
          transformOrigin: 'center',
          marginLeft: '0.05em',
          marginRight: '0.05em',
        }}
      >
        樂
      </span>
    </span>
  );
}

export default Wordmark;
