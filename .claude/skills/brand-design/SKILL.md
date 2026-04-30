---
name: brand-design
description: 모여락 같은 경량 서비스의 브랜드 아이덴티티(로고 SVG, 컬러/타이포/스페이싱 토큰, 컴포넌트 가이드)를 만든다. 디자이너(designer) 에이전트가 사용한다. 로고 디자인, 디자인 시스템 구축, 컬러 팔레트 정의, SVG 로고 작성 요청 시 반드시 트리거.
---

# Brand Design 스킬

서비스의 비주얼 아이덴티티를 만든다. 산출물은 모두 코드로 즉시 적용 가능한 형태(SVG, CSS 변수, Tailwind config)로 낸다.

## 산출물 구조

| 파일 | 역할 |
|------|------|
| `02_designer_brand.md` | 브랜드 컨셉 (톤, 무드, 의사결정 근거) |
| `02_designer_logo.svg` | 풀컬러 로고 (워드마크 포함) |
| `02_designer_logo-mono.svg` | 단색 로고 |
| `02_designer_logo-mark.svg` | 심볼만 (앱 아이콘/파비콘) |
| `02_designer_tokens.md` | 디자인 토큰 (CSS 변수 + Tailwind config) |
| `02_designer_components.md` | 주요 컴포넌트 스타일 가이드 |

## 모여락 로고 디자인 원칙

이름 **"모여 + 樂(즐길 락)"** = 모여서 즐거운 시간을 만드는 약속. **Lock(자물쇠) 의미는 사용하지 않는다.**

- **모여 모티브:** 점/원/사람 형상이 모여 하나의 형태를 이루는 구성
- **樂 모티브:** 따뜻한 액센트 컬러, 둥근 곡선, 미소·웃는 입모양 같은 즐거움의 직관적 표현
- **자물쇠/잠금 모티브 금지** — 키홀, shackle, 자물쇠 본체 형상 사용 안 함

권장 컨셉:
- (A) 사람들이 손을 맞잡거나 어깨동무하여 원/별 모양을 이루는 구성
- (B) 여러 점이 모여 미소 짓는 얼굴/별/꽃을 이루는 구성
- (C) "樂"의 한자 형태에서 영감을 받은 추상 심볼 (직접 한자 그대로 두는 것 금지 — 시각적으로 친근하게 변형)

워드마크 처리: "모여**락**"의 마지막 글자 **락**을 액센트 컬러로 강조하여 樂의 의미를 시각적으로 살린다. 한자 "樂"을 작은 첨자로 옆에 놓는 것은 선택적으로 허용.

## 컬러 시스템 가이드라인

친구 간 가벼운 약속 서비스이므로:

- **Primary**: 따뜻한 코랄/오렌지 계열 (예: `#FF6B5C`) — 즐거움, 모임의 활기
- **Secondary**: 부드러운 보라/네이비 (예: `#5B5FCF`) — 신뢰감, 가독성 보조
- **Accent**: 노랑 (예: `#FFD166`) — 락(樂)의 즐거움 강조
- **Neutral**: 따뜻한 그레이 (`#FAFAF7`, `#2D2A26` 등 — 차가운 회색 대신)

차가운 비즈니스 톤(파랑+회색+검정) 금지.

## 디자인 토큰 작성 형식

`02_designer_tokens.md`에 두 형식 모두 기록:

```css
/* CSS 변수 (globals.css에 그대로 복붙) */
:root {
  --color-primary: #FF6B5C;
  --color-primary-hover: #FF5544;
  --color-secondary: #5B5FCF;
  --color-accent: #FFD166;
  --color-bg: #FAFAF7;
  --color-fg: #2D2A26;
  --color-muted: #8A847C;
  --color-border: #E8E4DD;

  --font-display: 'Pretendard', system-ui, sans-serif;
  --font-body: 'Pretendard', system-ui, sans-serif;

  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 20px;
  --radius-pill: 999px;

  --shadow-sm: 0 1px 2px rgba(0,0,0,0.04);
  --shadow-md: 0 4px 12px rgba(0,0,0,0.08);

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
}
```

```ts
// Tailwind config (tailwind.config.ts에 매핑)
export const moyeolockTheme = {
  colors: {
    primary: { DEFAULT: '#FF6B5C', hover: '#FF5544' },
    secondary: '#5B5FCF',
    accent: '#FFD166',
    bg: '#FAFAF7',
    fg: '#2D2A26',
    muted: '#8A847C',
    border: '#E8E4DD',
  },
  borderRadius: { sm: '8px', md: '12px', lg: '20px', pill: '999px' },
}
```

## SVG 로고 작성 규칙

1. **viewBox 사용** — 크기 무관 스케일
2. **fill에 토큰 컬러 hex 직접 사용** (currentColor도 가능)
3. **외부 이미지/폰트 참조 금지** — 텍스트는 `<text>`보다 `<path>`로 변환 권장 (폰트 의존 회피). 단순화를 위해 워드마크는 시스템 폰트 `<text>`로 두되 `font-family`를 명시.
4. **세 버전:**
   - `logo.svg`: 심볼 + 워드마크 "모여락" 가로 조합
   - `logo-mono.svg`: 단색 (currentColor)
   - `logo-mark.svg`: 심볼만 정사각형 (예: 64x64 viewBox)

## 컴포넌트 가이드 형식

`02_designer_components.md`에 주요 컴포넌트별 상태 스타일을 기록:

```markdown
### Button — Primary

| 상태 | 배경 | 글자 | 라운드 | 패딩 | 그림자 |
|------|------|------|--------|------|--------|
| 기본 | primary | white | md | 12px 24px | shadow-md |
| 호버 | primary-hover | white | md | 12px 24px | shadow-md |
| 비활성 | border | muted | md | 12px 24px | none |

### Card

- 배경: white
- 라운드: lg
- 패딩: 24px
- 그림자: shadow-md
- 보더: 1px solid border (그림자가 약할 때만)
```

## 작성 순서

1. `02_designer_brand.md` — 컨셉/키워드/근거 먼저 (전체 결정의 기준)
2. `02_designer_tokens.md` — 컬러/타이포/스페이싱 토큰 (로고 색이 여기서 결정됨)
3. `02_designer_logo*.svg` — 토큰 기반으로 3종 동시 작성
4. `02_designer_components.md` — 토큰을 조합한 컴포넌트 가이드

## 후속 수정 시

- 토큰 변경 시 모든 파일을 함께 갱신 (로고 색, 컴포넌트 색이 토큰을 참조하므로)
- 변경 이력은 `02_designer_brand.md` 하단에 기록
