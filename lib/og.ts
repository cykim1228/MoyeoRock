import type { Metadata } from 'next';
import { BASE_PATH, ZZAN_HUB_URL } from './paths';

/** 링크 미리보기(카카오톡 등)의 기준 주소. 짠허브 주소로 통일한다. */
export const SITE_ORIGIN = new URL(ZZAN_HUB_URL);

const SITE_NAME = '모여락';
const OG_IMAGE = { url: `${BASE_PATH}/og.png`, width: 1200, height: 630, alt: '모여락 — 함께 모여서 즐기자!' };

/**
 * 한 페이지의 링크 미리보기 정보를 만든다.
 * openGraph 는 하위 경로에서 통째로 덮어써지므로, 이미지까지 매번 같이 넣는다.
 * @param path 앱 안의 경로. 예: '' (홈), '/e/abc'
 */
export function previewMetadata(title: string, description: string, path: string): Metadata {
  const url = `${BASE_PATH}${path}`;
  return {
    title,
    description,
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'ko_KR', title, description, url, images: [OG_IMAGE] },
    twitter: { card: 'summary_large_image', title, description, images: [OG_IMAGE.url] },
  };
}
