'use client';
import * as React from 'react';
import Link from 'next/link';
import { forgetEvent, readRecentEvents, type RecentEvent } from '@/lib/recent';

function agoLabel(at: number): string {
  const minutes = Math.max(0, Math.round((Date.now() - at) / 60000));
  if (minutes < 1) return '방금';
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}시간 전`;
  return `${Math.floor(minutes / 60 / 24)}일 전`;
}

/** 랜딩의 '최근 약속'. 이 브라우저에서 열어 본 약속이 없으면 아무것도 그리지 않는다. */
export function RecentEvents() {
  const [items, setItems] = React.useState<RecentEvent[]>([]);
  React.useEffect(() => {
    setItems(readRecentEvents());
  }, []);
  if (items.length === 0) return null;

  return (
    <section className="px-5 pb-12" aria-labelledby="recent-title">
      <div className="max-w-[640px] mx-auto w-full">
        <h2 id="recent-title" className="text-lg font-bold text-fg">
          최근 약속
        </h2>
        <p className="mt-1 text-sm text-muted">이 브라우저에서 열어 본 약속이에요.</p>
        <ul className="mt-4 flex flex-col gap-2">
          {items.map((item) => (
            <li
              key={item.slug}
              className="flex items-center gap-2 bg-surface rounded-[16px] border border-border shadow-xs pl-4 pr-2"
            >
              <Link
                href={`/e/${encodeURIComponent(item.slug)}`}
                className="flex-1 min-w-0 flex items-center justify-between gap-3 py-3"
              >
                <span className="font-semibold text-fg truncate">{item.name}</span>
                <span className="text-xs text-muted whitespace-nowrap">{agoLabel(item.at)}</span>
              </Link>
              <button
                type="button"
                onClick={() => setItems(forgetEvent(item.slug))}
                aria-label={`${item.name} 목록에서 지우기`}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full text-muted hover:bg-neutral hover:text-fg transition-colors"
              >
                <span aria-hidden>×</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default RecentEvents;
