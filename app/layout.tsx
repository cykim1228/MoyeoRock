import type { Metadata, Viewport } from 'next';
import './globals.css';
import { GlobalHeader } from '@/components/GlobalHeader';
import { GlobalFooter } from '@/components/GlobalFooter';
import { SITE_ORIGIN, previewMetadata } from '@/lib/og';

const SITE_TITLE = '모여락 — 함께 모여서 가능한 시간을 모아보세요';
const SITE_DESCRIPTION =
  '친구들과 가능한 시간을 모아 함께 즐길 약속을 잡는 경량 약속 조율 서비스. 가입 없이 링크 한 번으로.';

/**
 * 화면이 그려지기 전에 테마를 정한다. 고른 값(zzan.theme)이 없으면 기기 설정을 따른다.
 * 고른 값은 짠짠의 모든 서비스가 함께 쓴다 — 같은 주소 아래라 저장 칸이 같다.
 */
const THEME_SCRIPT = `(function(){var k="zzan.theme",d=matchMedia("(prefers-color-scheme: dark)"),r=document.documentElement;
function a(){var v=null;try{v=localStorage.getItem(k)}catch(e){}r.dataset.theme=v==="light"||v==="dark"?v:d.matches?"dark":"light"}
a();d.addEventListener("change",a);addEventListener("storage",a)})()`;
export const metadata: Metadata = {
  metadataBase: SITE_ORIGIN,
  ...previewMetadata(SITE_TITLE, SITE_DESCRIPTION, ''),
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F5F2EC' },
    { media: '(prefers-color-scheme: dark)', color: '#1B1B1B' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-theme은 아래 스크립트가 붙이므로 서버가 그린 것과 달라도 경고하지 않게 한다.
    <html lang="ko" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-[100dvh] flex flex-col bg-bg text-fg">
        <GlobalHeader />
        <div className="flex-1 flex flex-col">{children}</div>
        <GlobalFooter />
      </body>
    </html>
  );
}
