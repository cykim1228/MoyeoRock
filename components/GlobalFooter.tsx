import * as React from 'react';

/**
 * 모든 페이지 공통 글로벌 푸터 (자연 위치, sticky 아님)
 * 1행: 부설명 (text-sm muted)
 * 2행: 카피라이트 (text-xs muted)
 */
export function GlobalFooter() {
  return (
    <footer
      role="contentinfo"
      className="border-t border-border text-center"
      style={{
        paddingTop: 24,
        paddingBottom: 'calc(32px + env(safe-area-inset-bottom))',
        paddingLeft: 16,
        paddingRight: 16,
      }}
    >
      <p
        className="text-xs"
        style={{ color: 'var(--color-fg-soft)' }}
      >
        함께 모이는 시간
      </p>
      <p
        className="text-xs"
        style={{ color: 'var(--color-muted)', marginTop: 6 }}
      >
        © 2026 심야게임방
      </p>
    </footer>
  );
}

export default GlobalFooter;
