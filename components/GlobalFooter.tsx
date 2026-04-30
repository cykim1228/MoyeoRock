import * as React from 'react';

/**
 * 모든 페이지 공통 글로벌 푸터 (자연 위치, sticky 아님)
 * 1행: 슬로건 (작은 dot + 슬로건 / 차분한 톤)
 * 2행: 카피라이트 (text-xs muted)
 */
export function GlobalFooter() {
  return (
    <footer
      role="contentinfo"
      className="border-t border-border"
      style={{
        paddingTop: 28,
        paddingBottom: 'calc(32px + env(safe-area-inset-bottom))',
        paddingLeft: 16,
        paddingRight: 16,
      }}
    >
      <div className="max-w-[1080px] mx-auto w-full flex flex-col items-center gap-2 text-center">
        <p
          className="inline-flex items-center gap-2 text-sm font-medium"
          style={{ color: 'var(--color-fg-soft)' }}
        >
          <span
            aria-hidden
            className="inline-block w-1.5 h-1.5 rounded-full"
            style={{ background: 'var(--color-primary)' }}
          />
          함께 모이는 즐거운 시간
        </p>
        <p
          className="text-xs"
          style={{ color: 'var(--color-muted)' }}
        >
          Copyright 2026. 심야게임방 Co. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export default GlobalFooter;
