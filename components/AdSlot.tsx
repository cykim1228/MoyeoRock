'use client';
import * as React from 'react';
import { ADSENSE, DIRECT_ADS, HOUSE_ADS, type AdSlotName, type BannerAd } from '@/lib/ads';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const ADSENSE_SRC = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

function loadAdSense() {
  if (document.querySelector(`script[src^="${ADSENSE_SRC}"]`)) return;
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `${ADSENSE_SRC}?client=${encodeURIComponent(ADSENSE.client)}`;
  document.head.appendChild(script);
}

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** 직접 광고 링크에 어느 칸에서 왔는지 붙인다. */
const withSource = (href: string, slot: AdSlotName) => {
  const url = new URL(href);
  url.searchParams.set('utm_content', `moyeorock-${slot}`);
  return url.toString();
};

/**
 * 광고 한 칸. 통짜 이미지 배너 — 넓은 화면(md 이상) 728×90, 좁은 화면 320×100. 오른쪽 위에 「광고」 표시.
 * 직접 받은 광고·AdSense·짠짠의 다른 서비스를 한 묶음으로 모아 무작위로 하나 고른다(lib/ads.ts).
 * 칸은 늘 같은 크기를 차지해서, 이미지가 늦게 떠도 아래 내용이 밀리지 않는다.
 */
export function AdSlot({ slot, className = '' }: { slot: AdSlotName; className?: string }) {
  // 서버가 그린 화면과 어긋나지 않게, 어떤 배너를 보여줄지는 화면에 붙은 뒤 고른다.
  const [chosen, setChosen] = React.useState<{ ad: BannerAd; external: boolean } | { unit: string } | null>(null);
  const pushed = React.useRef(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      const today = new Date().toLocaleDateString('sv-SE');
      const direct = DIRECT_ADS.filter((ad) => (!ad.from || ad.from <= today) && (!ad.until || today <= ad.until));
      const unit = ADSENSE.client ? ADSENSE.slots[slot] : undefined;
      const choice = pick<'adsense' | { ad: BannerAd; external: boolean }>([
        ...direct.map((ad) => ({ ad: { ...ad, href: withSource(ad.href, slot) }, external: true })),
        ...HOUSE_ADS.map((ad) => ({ ad, external: false })),
        ...(unit ? (['adsense'] as const) : []),
      ]);
      setChosen(choice === 'adsense' && unit ? { unit } : choice === 'adsense' ? null : choice);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [slot]);

  React.useEffect(() => {
    if (!chosen || !('unit' in chosen) || pushed.current) return;
    pushed.current = true;
    loadAdSense();
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  }, [chosen]);

  const frame = 'w-[320px] aspect-[320/100] md:w-[728px] md:aspect-[728/90] max-w-full';

  if (chosen && 'unit' in chosen) {
    return (
      <aside aria-label="광고" className={`flex flex-col items-center gap-1.5 ${className}`}>
        <span className="w-[320px] md:w-[728px] max-w-full text-right text-[11px] leading-none text-muted">광고</span>
        <div className={`${frame} overflow-hidden`}>
          <ins className="adsbygoogle block w-full h-full" data-ad-client={ADSENSE.client} data-ad-slot={chosen.unit} />
        </div>
      </aside>
    );
  }

  return (
    <aside aria-label="광고" className={`flex justify-center ${className}`}>
      {chosen ? (
        <a
          href={chosen.ad.href}
          {...(chosen.external ? { target: '_blank', rel: 'sponsored noopener' } : {})}
          className={`${frame} relative block overflow-hidden rounded-xl bg-surface-sunken shadow-sm hover:shadow-md transition-shadow`}
        >
          <picture>
            <source media="(max-width: 767px)" srcSet={chosen.ad.img320} />
            <img src={chosen.ad.img728} alt={chosen.ad.alt} width={728} height={90} loading="lazy" decoding="async" className="block w-full h-full object-cover" />
          </picture>
          <span className="pointer-events-none absolute top-2.5 right-3.5 px-1.5 py-0.5 rounded-pill bg-black/45 text-white text-[10.5px] font-semibold leading-[1.3]">
            광고
          </span>
        </a>
      ) : (
        <div aria-hidden className={frame} />
      )}
    </aside>
  );
}

export default AdSlot;
