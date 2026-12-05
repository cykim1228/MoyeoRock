/**
 * 앱이 올라가는 하위 경로. next.config.ts 의 basePath 와 같은 값이 환경변수로 들어온다.
 * Link / router 는 Next 가 알아서 붙여 주지만, fetch 와 직접 만드는 URL 은 붙여 주지 않는다.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** fetch 처럼 Next 가 하위 경로를 붙여 주지 않는 호출에 쓴다. 예: withBasePath('/api/events') */
export const withBasePath = (path: string) => `${BASE_PATH}${path}`;

/** 짠짠이 만든 서비스 모음 (짠허브) 과 형제 서비스 주소 */
export const ZZAN_HUB_URL = 'https://zzanzzan.vercel.app';
export const ZZAN_SERVICES = [
  { name: '짠허브', description: '짠짠 서비스 모음', href: `${ZZAN_HUB_URL}/` },
  { name: '모여락', description: '약속 잡기', href: `${ZZAN_HUB_URL}/moyeorock` },
  { name: '짠내항공', description: '가까운 해외 항공권 최저가', href: `${ZZAN_HUB_URL}/zzannae-air/` },
  { name: '미픽', description: '보드게임 기록', href: `${ZZAN_HUB_URL}/meepick` },
  { name: '짠딜', description: '핫딜 모아 보기', href: `${ZZAN_HUB_URL}/zzandeal/` },
] as const;
