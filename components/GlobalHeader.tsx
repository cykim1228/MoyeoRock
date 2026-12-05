'use client';
import * as React from 'react';
import Link from 'next/link';
import { Wordmark } from './Wordmark';
import { ZZAN_HUB_URL } from '@/lib/paths';
import { ThemeToggle } from './ThemeToggle';

/**
 * 모든 페이지 공통 글로벌 헤더 (sticky 56px)
 * 좌측: §37 Wordmark "모여樂" (medium)
 * 우측: 테마 바꾸기 버튼 + 짠허브(짠짠 서비스 모음) 로 가는 링크
 *
 * 데스크톱에서는 max-w-[1080px] mx-auto 컨테이너로 가운데 정렬.
 */
export function GlobalHeader() {
  return (
    <header
      role="banner"
      className="sticky top-0 z-30 border-b border-border"
      style={{
        background: 'color-mix(in srgb, var(--color-bg) 86%, transparent)',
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
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <a
            href={`${ZZAN_HUB_URL}/`}
            className="inline-flex items-center gap-1 rounded-pill bg-neutral px-4 h-9 text-[13px] font-semibold text-fg hover:bg-neutral-hover transition-colors whitespace-nowrap"
          >
            짠짠의 다른 서비스
            <span aria-hidden>→</span>
          </a>
        </div>
      </div>
    </header>
  );
}

export default GlobalHeader;
