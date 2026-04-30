'use client';
import * as React from 'react';
import Link from 'next/link';
import { Wordmark } from './Wordmark';

/**
 * 모든 페이지 공통 글로벌 헤더 (sticky 56px)
 * 좌측: §37 Wordmark "모여樂" (medium)
 * 우측: 빈 슬롯 (P1 확장 자리)
 */
export function GlobalHeader() {
  return (
    <header
      role="banner"
      className="sticky top-0 z-30 border-b border-border"
      style={{
        background: 'rgba(250, 247, 242, 0.95)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
    >
      <div className="h-14 flex items-center justify-between px-4 md:px-6">
        <Link
          href="/"
          aria-label="모여락 홈"
          className="inline-flex items-center rounded-md hover:bg-surface-sunken px-1 py-1 transition-colors"
        >
          <Wordmark size="medium" />
        </Link>
        <div aria-hidden />
      </div>
    </header>
  );
}

export default GlobalHeader;
