import type { Metadata } from 'next';
import { findEvent } from '@/lib/repo';
import { isValidSlug } from '@/lib/slug';
import { formatDateRange } from '@/lib/dates';
import { previewMetadata } from '@/lib/og';

const FALLBACK_TITLE = '약속에 초대받았어요 — 모여락';
const FALLBACK_DESCRIPTION = '링크를 열어 가능한 시간을 알려주세요.';

/**
 * 약속 링크를 공유했을 때 뜨는 미리보기.
 * 약속 이름과 날짜를 보여주되, 접근 비밀번호가 걸린 약속은 API 와 마찬가지로 내용을 드러내지 않는다.
 */
export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const path = `/e/${slug}`;
  if (!isValidSlug(slug)) return previewMetadata(FALLBACK_TITLE, FALLBACK_DESCRIPTION, path);

  try {
    const event = await findEvent(slug);
    if (!event || event.access_password_hash) {
      return previewMetadata(FALLBACK_TITLE, FALLBACK_DESCRIPTION, path);
    }
    return previewMetadata(
      `${event.name} — 모여락`,
      `${formatDateRange(event.date_start, event.date_end)} · 링크를 열어 가능한 시간을 알려주세요.`,
      path,
    );
  } catch {
    // 미리보기 때문에 페이지가 깨지지 않게, 조회에 실패하면 기본 문구로 둔다.
    return previewMetadata(FALLBACK_TITLE, FALLBACK_DESCRIPTION, path);
  }
}

export default function EventLayout({ children }: { children: React.ReactNode }) {
  return children;
}
