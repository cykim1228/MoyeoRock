'use client';
import * as React from 'react';

interface Props {
  /**
   * 가로 스크롤이 일어나는 컨테이너의 ref (`overflow-x: auto` 가 적용된 div).
   * 이 컴포넌트는 그 컨테이너의 sibling 으로 배치되며, **부모는 `position: relative` 여야 한다**.
   */
  scrollRef: React.RefObject<HTMLDivElement | null>;
  /**
   * 한 번 클릭 시 이동할 거리.
   *  - 0~1 사이 비율: clientWidth × 비율 (기본 0.7)
   *  - 1 이상 정수: 그대로 px
   */
  step?: number;
  /**
   * 버튼 가로 두께 (px). 기본 40.
   */
  buttonWidth?: number;
}

/**
 * TimeGrid / Heatmap 같은 가로 스크롤 그리드 위에 겹쳐 표시되는
 * 좌/우 세로 스트립 이동 버튼.
 *
 * 형태:
 *   - 그리드 부모 컨테이너의 `top: 0; bottom: 0` 으로 전체 높이 점유
 *   - 가로 폭은 buttonWidth (기본 40px) — 모바일 터치 친화
 *   - 가장자리 쪽이 진하고 안쪽으로 투명해지는 그라데이션
 *   - chevron 아이콘은 세로 중앙
 *
 * 표시 조건:
 *   - 좌측: scrollLeft > 1
 *   - 우측: scrollLeft + clientWidth < scrollWidth - 1
 *   - 그리드가 화면에 다 들어가면 (scrollWidth <= clientWidth) 둘 다 숨김
 *
 * 클릭/포커스 동작:
 *   - clientWidth × step 만큼 `scrollBy({ behavior: 'smooth' })`
 *   - aria-label, 키보드 포커스, Enter/Space 가능 (button 기본 동작)
 *   - touch-action: manipulation (더블탭 줌 방지)
 *
 * 반응:
 *   - scroll 이벤트 (rAF throttle) 로 좌/우 표시 갱신
 *   - ResizeObserver 로 컨테이너 크기 변화에도 갱신
 *
 * 셀 paint 간섭 방지:
 *   - 버튼 영역은 z-[2], pointer-events: auto — 가장 먼저 캡처
 *   - 그라데이션 자체가 시각 단서이므로 별도 edge fade 는 두지 않음
 */
export function HorizontalScrollOverlay({ scrollRef, step = 0.7, buttonWidth = 40 }: Props) {
  const [showLeft, setShowLeft] = React.useState(false);
  const [showRight, setShowRight] = React.useState(false);

  const update = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) {
      setShowLeft(false);
      setShowRight(false);
      return;
    }
    const { scrollLeft, clientWidth, scrollWidth } = el;
    if (scrollWidth <= clientWidth + 1) {
      // 데스크톱 — 그리드가 화면에 다 들어감
      setShowLeft(false);
      setShowRight(false);
      return;
    }
    setShowLeft(scrollLeft > 1);
    setShowRight(scrollLeft + clientWidth < scrollWidth - 1);
  }, [scrollRef]);

  // scroll / resize 리스너 + ResizeObserver
  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId != null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        update();
      });
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', update);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => update());
      ro.observe(el);
      // 자식(그리드 본체)의 너비 변화도 감지
      const firstChild = el.firstElementChild;
      if (firstChild) ro.observe(firstChild);
    }

    // 마운트 직후 1회 동기화 — useEffect 시점에 layout 완료
    update();

    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', update);
      if (rafId != null) window.cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
    };
  }, [scrollRef, update]);

  const scrollByStep = React.useCallback(
    (direction: 1 | -1) => {
      const el = scrollRef.current;
      if (!el) return;
      const distance = step > 0 && step <= 1 ? el.clientWidth * step : step;
      el.scrollBy({ left: direction * distance, behavior: 'smooth' });
    },
    [scrollRef, step],
  );

  // 가장자리 쪽이 진하고 안쪽이 투명해지는 그라데이션 — 그리드 콘텐츠가 살짝 비치는 톤
  const leftGradient =
    'linear-gradient(to right, var(--color-surface) 0%, color-mix(in srgb, var(--color-surface) 92%, transparent) 35%, color-mix(in srgb, var(--color-surface) 55%, transparent) 70%, color-mix(in srgb, var(--color-surface) 0%, transparent) 100%)';
  const rightGradient =
    'linear-gradient(to left, var(--color-surface) 0%, color-mix(in srgb, var(--color-surface) 92%, transparent) 35%, color-mix(in srgb, var(--color-surface) 55%, transparent) 70%, color-mix(in srgb, var(--color-surface) 0%, transparent) 100%)';

  return (
    <>
      {/* 좌측 세로 스트립 버튼 */}
      {showLeft && (
        <button
          type="button"
          aria-label="이전 날짜로 스크롤"
          onClick={() => scrollByStep(-1)}
          className="moyeo-scroll-strip moyeo-scroll-strip--left absolute z-[2] flex items-center justify-center text-fg-soft transition-all"
          style={{
            left: 0,
            top: 0,
            bottom: 0,
            width: buttonWidth,
            background: leftGradient,
            borderTopLeftRadius: 8,
            borderBottomLeftRadius: 8,
            borderTopRightRadius: 4,
            borderBottomRightRadius: 4,
            border: 'none',
            touchAction: 'manipulation',
            cursor: 'pointer',
            padding: 0,
          }}
        >
          {/* 좌측 chevron */}
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden
            style={{ filter: 'drop-shadow(0 1px 1px rgba(0, 0, 0, 0.08))' }}
          >
            <path
              d="M15 18l-6-6 6-6"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}

      {/* 우측 세로 스트립 버튼 */}
      {showRight && (
        <button
          type="button"
          aria-label="다음 날짜로 스크롤"
          onClick={() => scrollByStep(1)}
          className="moyeo-scroll-strip moyeo-scroll-strip--right absolute z-[2] flex items-center justify-center text-fg-soft transition-all"
          style={{
            right: 0,
            top: 0,
            bottom: 0,
            width: buttonWidth,
            background: rightGradient,
            borderTopRightRadius: 8,
            borderBottomRightRadius: 8,
            borderTopLeftRadius: 4,
            borderBottomLeftRadius: 4,
            border: 'none',
            touchAction: 'manipulation',
            cursor: 'pointer',
            padding: 0,
          }}
        >
          {/* 우측 chevron */}
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden
            style={{ filter: 'drop-shadow(0 1px 1px rgba(0, 0, 0, 0.08))' }}
          >
            <path
              d="M9 6l6 6-6 6"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
    </>
  );
}

export default HorizontalScrollOverlay;
