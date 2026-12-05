// 모여락 로고 — designer SVG 3종을 variant prop으로 분기.
// 컨셉: "다섯 점이 모여 미소가 되다". 자물쇠 형상 / 키홀 / shackle 일체 없음.

import * as React from 'react';

export type LogoVariant = 'full' | 'mono' | 'mark';

interface LogoProps extends React.SVGProps<SVGSVGElement> {
  variant?: LogoVariant;
  /** 픽셀 높이 (기본: variant별 자연 비율 유지) */
  size?: number;
}

export function Logo({ variant = 'full', size, className, ...rest }: LogoProps) {
  if (variant === 'mark') {
    const h = size ?? 40;
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        role="img"
        aria-label="모여락"
        width={h}
        height={h}
        className={className}
        {...rest}
      >
        <path
          d="M 16 36 Q 32 54, 48 36"
          fill="none"
          stroke="#FF7A66"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="22" cy="24" r="4" fill="#5B5FCF" />
        <circle cx="42" cy="24" r="4" fill="#FF7A66" />
        <circle cx="14" cy="32" r="3" fill="#FFC83D" />
        <circle cx="50" cy="32" r="3" fill="#FF7A66" />
        <circle cx="32" cy="50" r="3" fill="#5B5FCF" />
      </svg>
    );
  }

  if (variant === 'mono') {
    const h = size ?? 32;
    const w = (h * 240) / 64;
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 240 64"
        role="img"
        aria-label="모여락"
        width={w}
        height={h}
        fill="currentColor"
        className={className}
        {...rest}
      >
        <g>
          <path
            d="M 16 36 Q 32 54, 48 36"
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="22" cy="24" r="4" />
          <circle cx="42" cy="24" r="4" />
          <circle cx="14" cy="32" r="3" />
          <circle cx="50" cy="32" r="3" />
          <circle cx="32" cy="50" r="3" />
        </g>
        <g
          fontFamily="'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', system-ui, sans-serif"
          fontWeight={700}
          fontSize={30}
          letterSpacing={-1}
          fill="currentColor"
        >
          <text x={78} y={42}>모여락</text>
        </g>
      </svg>
    );
  }

  // full
  const h = size ?? 32;
  const w = (h * 240) / 64;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 240 64"
      role="img"
      aria-label="모여락"
      width={w}
      height={h}
      className={className}
      {...rest}
    >
      <g>
        <path
          d="M 16 36 Q 32 54, 48 36"
          fill="none"
          stroke="#FF7A66"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="22" cy="24" r="4" fill="#5B5FCF" />
        <circle cx="42" cy="24" r="4" fill="#FF7A66" />
        <circle cx="14" cy="32" r="3" fill="#FFC83D" />
        <circle cx="50" cy="32" r="3" fill="#FF7A66" />
        <circle cx="32" cy="50" r="3" fill="#5B5FCF" />
      </g>
      <g
        fontFamily="'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', system-ui, sans-serif"
        fontWeight={700}
        fontSize={30}
        letterSpacing={-1}
      >
        <text x={78} y={42} fill="var(--color-fg)">모여</text>
        <text x={148} y={42} fill="#FF7A66">락</text>
      </g>
    </svg>
  );
}

export default Logo;
