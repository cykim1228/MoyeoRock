/**
 * 광고 설정. 광고는 통짜 이미지 배너다 — 넓은 화면 728×90, 좁은 화면 320×100 (이미지는 두 배 크기로 받는다).
 * 아래 셋을 한 묶음으로 모아 칸마다 무작위로 하나씩 보여준다(components/AdSlot.tsx).
 *   DIRECT_ADS — 직접 받은 광고주 배너 중 게재 기간 안의 것. 이미지는 짠허브 ads/<광고주>/.
 *                링크에는 어느 칸에서 왔는지 utm_content 가 붙는다(예: moyeorock-landing).
 *   ADSENSE    — client 와 칸 이름별 광고 단위 ID 가 있으면 Google AdSense 한 자리.
 *   HOUSE_ADS  — 짠짠의 다른 서비스 배너(이미지는 짠허브 ads/house/).
 * 실제 AdSense 를 켤 때는 짠허브(zzanzzan.vercel.app)의 맨 위 주소에 ads.txt 도 올려야 한다.
 * 짠딜·짠내항공은 각 저장소의 spot.js 에 같은 설정이 따로 있다.
 */
export type AdSlotName = 'landing' | 'status';

export type BannerAd = {
  name: string;
  href: string;
  alt: string;
  img728: string;
  img320: string;
  /** 넓은 배너(728×90)에서 「광고」 표시를 왼쪽 아래로 옮긴다 (배너 그림이 오른쪽 위를 쓸 때) */
  tag728?: 'bottom-left';
  /** 직접 광고만: 'YYYY-MM-DD' 기간 */
  from?: string;
  until?: string;
};

const HUB = 'https://zzanzzan.vercel.app';

export const DIRECT_ADS: BannerAd[] = [
  {
    name: '주상 사주',
    href: 'https://jusang.im/?utm_source=zzanzzan&utm_medium=banner&utm_campaign=saju',
    alt: '주상, 역법관 율이 풀어 드리는 타고난 내 사주 풀이',
    img728: `${HUB}/ads/jusang/saju-728x90.jpg`,
    img320: `${HUB}/ads/jusang/saju-320x100.jpg`,
  },
  {
    name: '주상 궁합',
    href: 'https://jusang.im/?utm_source=zzanzzan&utm_medium=banner&utm_campaign=gunghap',
    alt: '주상, 인연관 연화가 풀어 드리는 그 사람과 나의 궁합 풀이',
    img728: `${HUB}/ads/jusang/gunghap-728x90.jpg`,
    img320: `${HUB}/ads/jusang/gunghap-320x100.jpg`,
  },
  {
    name: 'Oh, Sheet!',
    // 출시 전이라 아직 상점 페이지가 없어 Steam 첫 화면으로 보낸다. 상점 주소가 생기면 바꾼다.
    href: 'https://store.steampowered.com/?utm_source=zzanzzan&utm_medium=banner&utm_campaign=ohsheet',
    alt: 'Oh, Sheet! 친구를 책상 밖으로 날려 버려! 최대 8명 온라인 종이 난투, Steam 찜하기',
    img728: `${HUB}/ads/ohsheet/wishlist-728x90.png`,
    img320: `${HUB}/ads/ohsheet/wishlist-320x100.png`,
    tag728: 'bottom-left',
  },
];

export const ADSENSE = {
  client: '', // 예: 'ca-pub-1234567890123456'
  slots: {} as Partial<Record<AdSlotName, string>>,
};

const house = (name: string, key: string, href: string, alt: string): BannerAd => ({
  name,
  href,
  alt,
  img728: `${HUB}/ads/house/${key}-728x90.png`,
  img320: `${HUB}/ads/house/${key}-320x100.png`,
});

/** 짠짠의 다른 서비스 배너. 모여락 자신과 미픽은 넣지 않는다. */
export const HOUSE_ADS: BannerAd[] = [
  house('짠내항공', 'zzannae-air', `${HUB}/zzannae-air/`, '짠내항공 — 가까운 해외 왕복, 가장 싼 날부터'),
  house('짠딜', 'zzandeal', `${HUB}/zzandeal/`, '짠딜 — 흩어진 핫딜, 한곳에서 모아 보기'),
];
