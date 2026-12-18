import * as React from 'react';
import { ZZAN_SERVICES } from '@/lib/paths';

/**
 * 모든 페이지 공통 글로벌 푸터 (자연 위치, sticky 아님)
 * 0행: 짠짠 서비스 사이트맵 (짠허브 · 모여락 · 짠내항공 · 미픽 · 짠딜)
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
        {/* 짠짠 서비스 사이트맵 — 짠허브와 형제 서비스로 가는 길 */}
        <nav aria-label="짠짠 서비스" className="w-full max-w-[560px] mb-5">
          <p className="text-sm font-bold text-fg">
            모여락은 <span style={{ color: 'var(--color-primary)' }}>짠허브</span>의 서비스예요
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--color-muted)' }}>
            짠허브의 다른 서비스도 구경해 보세요.
          </p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {ZZAN_SERVICES.map((service) => (
              <li key={service.name}>
                <a
                  href={service.href}
                  className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3 h-9 text-sm hover:bg-surface-sunken transition-colors"
                >
                  <span className="font-semibold text-fg">{service.name}</span>
                  <span className="text-xs" style={{ color: 'var(--color-muted)' }}>
                    {service.description}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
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
          © 2026 ZZANZZAN. Licensed under <a href="https://creativecommons.org/licenses/by/4.0/deed.ko" rel="license" className="whitespace-nowrap underline underline-offset-2">CC BY 4.0</a>
        </p>
      </div>
    </footer>
  );
}

export default GlobalFooter;
