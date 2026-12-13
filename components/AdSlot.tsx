'use client';
import * as React from 'react';
import { ADSENSE, DIRECT_ADS, HOUSE_ADS, type AdSlotName, type BannerAd } from '@/lib/ads';
import { MascotSpot } from '@/components/Mascot';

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
 * 광고가 광고 차단기에 막히거나(이미지 요청 실패, 화면에서 숨겨짐) 비어 있으면 같은 크기의 회색 바탕에 소금통 그림만 보여준다.
 * 광고 자체를 다시 띄우려 하지는 않는다. 그래서 겉 칸과 그림에는 광고와 무관한 이름을 쓴다.
 */
export function AdSlot({ slot, className = '' }: { slot: AdSlotName; className?: string }) {
  // 서버가 그린 화면과 어긋나지 않게, 어떤 배너를 보여줄지는 화면에 붙은 뒤 고른다.
  const [chosen, setChosen] = React.useState<{ ad: BannerAd; external: boolean } | { unit: string } | null>(null);
  const pushed = React.useRef(false);
  const [blocked, setBlocked] = React.useState(false);
  const adRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      const today = new Date().toLocaleDateString('sv-SE');
      const direct = DIRECT_ADS.filter((ad) => ad.href && (!ad.from || ad.from <= today) && (!ad.until || today <= ad.until));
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
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* 막혀 있으면 아래 확인에서 소금통 그림으로 바뀐다 */
    }
  }, [chosen]);

  // 광고를 띄운 뒤 잠시 기다렸다가, 차단기가 숨겼거나 이미지가 깨졌거나 AdSense 가 비어 있으면 소금통 그림으로 바꾼다.
  React.useEffect(() => {
    if (!chosen) return;
    const timer = window.setTimeout(() => {
      const el = adRef.current;
      if (!el) return setBlocked(true);
      const style = getComputedStyle(el);
      const img = el.querySelector('img');
      const ins = el.querySelector('ins');
      const hidden = el.offsetHeight === 0 || style.display === 'none' || style.visibility === 'hidden';
      const broken = !!img && img.complete && img.naturalWidth === 0;
      const empty = !!ins && (ins.dataset.adStatus === 'unfilled' || ins.offsetHeight === 0 || !ins.querySelector('iframe'));
      if (hidden || broken || empty) setBlocked(true);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [chosen]);

  const frame = 'w-[320px] aspect-[320/100] md:w-[728px] md:aspect-[728/90] max-w-full';

  if (blocked) {
    return (
      <div className={`flex justify-center ${className}`}>
        <MascotSpot />
      </div>
    );
  }

  if (chosen && 'unit' in chosen) {
    return (
      <div className={`flex flex-col items-center gap-1.5 ${className}`}>
        <span className="w-[320px] md:w-[728px] max-w-full text-right text-[11px] leading-none text-muted">광고</span>
        <div ref={(el) => { adRef.current = el; }} className={`${frame} overflow-hidden`}>
          <ins className="adsbygoogle block w-full h-full" data-ad-client={ADSENSE.client} data-ad-slot={chosen.unit} />
        </div>
      </div>
    );
  }

  return (
    <div className={`flex justify-center ${className}`}>
      {chosen ? (
        <a
          ref={(el) => { adRef.current = el; }}
          href={chosen.ad.href}
          aria-label={`광고: ${chosen.ad.alt}`}
          {...(chosen.external ? { target: '_blank', rel: 'sponsored noopener' } : {})}
          className={`${frame} relative block overflow-hidden rounded-xl bg-surface-sunken shadow-sm hover:shadow-md transition-shadow`}
        >
          <picture>
            <source media="(max-width: 767px)" srcSet={chosen.ad.img320} />
            <img onError={() => setBlocked(true)} src={chosen.ad.img728} alt={chosen.ad.alt} width={728} height={90} loading="lazy" decoding="async" className="block w-full h-full object-cover" />
          </picture>
          <span className={`pointer-events-none absolute top-2.5 right-3.5 ${chosen.ad.tag728 === 'bottom-left' ? 'md:top-auto md:right-auto md:bottom-2.5 md:left-3.5' : ''} px-1.5 py-0.5 rounded-pill bg-black/45 text-white text-[10.5px] font-semibold leading-[1.3]`}>
            광고
          </span>
        </a>
      ) : (
        <div aria-hidden className={frame} />
      )}
    </div>
  );
}

export default AdSlot;
