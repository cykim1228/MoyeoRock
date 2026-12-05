// 이 브라우저에서 최근에 열어 본 약속. 가입이 없는 서비스라 링크를 잃어버리면 약속으로 돌아갈 길이 없어서,
// 열어 본 약속의 주소와 이름만 브라우저에 적어 둔다. 서버에는 보내지 않는다.
const KEY = 'moyeolock:recent';
const MAX = 8;

export interface RecentEvent {
  slug: string;
  name: string;
  /** 마지막으로 연 시각 (unix ms) */
  at: number;
}

export function readRecentEvents(): RecentEvent[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RecentEvent =>
        typeof item?.slug === 'string' && typeof item?.name === 'string' && typeof item?.at === 'number',
    );
  } catch {
    return [];
  }
}

function write(list: RecentEvent[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    /* 저장이 막힌 브라우저에서는 목록 없이 쓴다 */
  }
}

export function rememberEvent(slug: string, name: string) {
  write([{ slug, name, at: Date.now() }, ...readRecentEvents().filter((item) => item.slug !== slug)]);
}

export function forgetEvent(slug: string): RecentEvent[] {
  const next = readRecentEvents().filter((item) => item.slug !== slug);
  write(next);
  return next;
}
