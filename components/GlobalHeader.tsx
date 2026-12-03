'use client';
import * as React from 'react';
import Link from 'next/link';
import { Wordmark } from './Wordmark';
import { ZZAN_HUB_URL } from '@/lib/paths';

/**
 * 모든 페이지 공통 글로벌 헤더 (sticky 56px)
 * 좌측: §37 Wordmark "모여樂" (medium)
 * 우측: 짠허브(짠짠 서비스 모음) 로 가는 링크
 *
 * 데스크톱에서는 max-w-[1080px] mx-auto 컨테이너로 가운데 정렬.
 */
export function GlobalHeader() {
  return (
    <header
      role="banner"
      className="sticky top-0 z-30 border-b border-border"
      style={{
        background: 'rgba(250, 247, 242, 0.85)',
        backdropFilter: 'blur(10px) saturate(140%)',
        WebkitBackdropFilter: 'blur(10px) saturate(140%)',
      }}
    >
      <div className="max-w-[1080px] mx-auto w-full h-14 flex items-center justify-between px-4 md:px-6">
        <Link
          href="/"
          aria-label="모여락 홈"
          className="inline-flex items-center rounded-md hover:bg-surface-sunken px-2 py-1 -mx-2 transition-colors"
        >
          <Wordmark size="medium" />
        </Link>
        <a
          href={`${ZZAN_HUB_URL}/`}
          className="inline-flex items-center gap-1 rounded-pill border border-border px-3 h-8 text-xs font-semibold text-fg-soft hover:bg-surface-sunken transition-colors"
        >
          짠짠의 다른 서비스
          <span aria-hidden>→</span>
        </a>
      </div>
    </header>
  );
}

export default GlobalHeader;
