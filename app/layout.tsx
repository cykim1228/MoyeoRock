import type { Metadata, Viewport } from 'next';
import './globals.css';
import { GlobalHeader } from '@/components/GlobalHeader';
import { GlobalFooter } from '@/components/GlobalFooter';
import { SITE_ORIGIN, previewMetadata } from '@/lib/og';

const SITE_TITLE = '모여락 — 함께 모여서 가능한 시간을 모아보세요';
const SITE_DESCRIPTION =
  '친구들과 가능한 시간을 모아 함께 즐길 약속을 잡는 경량 약속 조율 서비스. 가입 없이 링크 한 번으로.';

export const metadata: Metadata = {
  metadataBase: SITE_ORIGIN,
  ...previewMetadata(SITE_TITLE, SITE_DESCRIPTION, ''),
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#F5F2EC',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-[100dvh] flex flex-col bg-bg text-fg">
        <GlobalHeader />
        <div className="flex-1 flex flex-col">{children}</div>
        <GlobalFooter />
      </body>
    </html>
  );
}
