'use client';
import * as React from 'react';

const THEME_KEY = 'zzan.theme'; // app/layout.tsx의 THEME_SCRIPT와 같은 칸
type Theme = 'light' | 'dark';

const currentTheme = (): Theme =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

/**
 * 테마 바꾸기 버튼. 지금 테마의 반대쪽 그림(밝을 때 달, 어두울 때 해)을 보여준다.
 * 기기 설정과 같은 쪽을 고르면 저장을 지워, 다시 기기 설정을 따라가게 한다.
 */
export function ThemeToggle() {
  const theme = React.useSyncExternalStore<Theme>(subscribe, currentTheme, () => 'light');
  const label = theme === 'dark' ? '밝은 테마로 바꾸기' : '어두운 테마로 바꾸기';

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    const system: Theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    try {
      if (next === system) localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {
      // 저장이 막힌 브라우저에서는 이번 화면에서만 바뀐다.
    }
    document.documentElement.dataset.theme = next;
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="inline-flex items-center justify-center size-9 shrink-0 rounded-pill bg-neutral text-fg hover:bg-neutral-hover transition-colors cursor-pointer"
    >
      <svg
        viewBox="0 0 24 24"
        width={18}
        height={18}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        {theme === 'dark' ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        )}
      </svg>
    </button>
  );
}

export default ThemeToggle;
