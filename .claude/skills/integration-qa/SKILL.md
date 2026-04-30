---
name: integration-qa
description: 기획↔디자인↔구현 산출물의 경계면 정합성을 교차 비교하여 누락/불일치를 찾는다. QA(qa) 에이전트가 사용한다. PM 명세, 디자인 토큰, 코드를 동시에 읽고 화면 커버리지/데이터 모델/디자인 토큰/로고/액션 핸들러의 동치성을 검증할 때 반드시 트리거.
---

# Integration QA 스킬

여러 레이어(PM 명세, Designer 토큰, Dev 코드)의 경계면을 교차 비교하여 정합성을 검증한다.

## 핵심 원칙: 경계면 교차 비교

QA의 본질은 "있다/없다"가 아니라 "**같은가/다른가**"이다. 두 레이어를 동시에 열어 동일 정보가 동일하게 표현되었는지 확인한다.

| 경계면 | 비교 대상 |
|--------|----------|
| PM 화면 ↔ Dev 라우트 | `01_pm_screens.md`의 화면 목록 vs `app/**/page.tsx` 파일 목록 |
| PM 데이터 모델 ↔ Dev 타입 | `01_pm_data-model.md` 인터페이스 vs `lib/types.ts` |
| Designer 토큰 ↔ Dev 토큰 | `02_designer_tokens.md` hex 값 vs `globals.css` + `tailwind.config.ts` |
| Designer 로고 SVG ↔ Dev 로고 컴포넌트 | `02_designer_logo*.svg` 의 path/viewBox vs `components/Logo.tsx` |
| PM 액션 ↔ Dev 핸들러 | 화면 명세의 각 액션 vs 페이지의 onClick/onSubmit |

## 검증 체크리스트

### 1. 화면 커버리지

```
PM 명세 화면 목록 → 매핑 → app/**/page.tsx
- 랜딩            → app/page.tsx
- 약속 만들기     → app/new/page.tsx
- 약속 상세       → app/meet/[id]/page.tsx
```

각 행을 PASS/FAIL로 표시. FAIL 시 어느 쪽이 누락인지 명시.

### 2. 데이터 모델 정합성

`01_pm_data-model.md` 의 인터페이스를 한 줄씩 `lib/types.ts` 와 비교:

| 필드 | PM 정의 | Dev 정의 | 결과 |
|------|---------|----------|------|
| Meet.id | string | string | PASS |
| Meet.title | string | string | PASS |
| Meet.candidates | Candidate[] | Candidate[] | PASS |

옵셔널 여부 (`?`), 타입, 이름이 모두 일치해야 PASS.

### 3. 디자인 토큰 정합성

```
designer: --color-primary: #FF6B5C
dev (globals.css): --color-primary: #FF6B5C  → PASS
dev (tailwind config): primary: { DEFAULT: '#FF6B5C' } → PASS
```

hex 값 한 글자라도 다르면 FAIL. designer 산출물에 없는데 코드에서 쓰는 색이 있으면 FAIL.

### 4. 로고 일치

`02_designer_logo.svg` 의 viewBox와 path를 `components/Logo.tsx`와 비교. 단순화: viewBox 일치 + 주요 path 개수 일치 + 색상 매핑 일치.

### 5. 액션 핸들러

각 화면 명세의 액션이 코드에 존재하는지:

```
화면: 약속 만들기 (/new)
  액션: "약속 만들기" 버튼 클릭 → meet 생성 → /meet/[id]로 이동
  코드: app/new/page.tsx 에 onSubmit 핸들러 + router.push 존재 → PASS
```

### 6. 빌드/타입체크

```bash
cd moyeolock
npm run build
```

통과 안 하면 즉시 FAIL.

## 리포트 형식

`_workspace/04_qa_report.md`:

```markdown
# QA 검증 리포트

**검증 일시:** {YYYY-MM-DD HH:mm}
**대상:** moyeolock (commit: {hash 또는 N/A})

## 요약
- 총 검증 항목: 23
- PASS: 20 / FAIL: 2 / WARN: 1

## 1. 화면 커버리지
| 화면 | 라우트 | 파일 | 결과 |
|------|--------|------|------|
| 랜딩 | / | app/page.tsx | ✅ PASS |
| 만들기 | /new | app/new/page.tsx | ✅ PASS |
| 상세 | /meet/[id] | app/meet/[id]/page.tsx | ✅ PASS |

## 2. 데이터 모델
...

## FAIL 상세
### FAIL-1: Designer 토큰 불일치
- designer 명세: `--color-accent: #FFD166`
- dev 구현 (`tailwind.config.ts:18`): `accent: '#FFD100'` ← 끝자리 다름
- 권고: `tailwind.config.ts`의 accent를 `#FFD166`으로 수정

## 권고 수정 작업
1. {파일:줄}에서 {내용} 수정
```

## 검증 실행 순서

1. 모든 산출물 파일 읽기 (PM 4종, Designer 6종, Dev 코드 일부)
2. 위 6개 체크리스트 순서대로 비교
3. 각 항목별 PASS/FAIL/WARN 결정
4. 리포트 작성
5. FAIL이 있으면 책임 에이전트(pm/designer/dev)에게 SendMessage로 즉시 알림

## 점진적 QA

전체 완료 후 1회보다 **각 단계 직후 부분 QA**가 효과적:

- PM 산출물 완료 → 데이터 모델 자체 모순 검증
- Designer 산출물 완료 → PM 화면을 모두 커버하는 컴포넌트 가이드인지
- Dev 1차 완료 → 전체 6개 체크리스트

## 후속 검증 시

- 이전 리포트의 FAIL 항목이 PASS로 전환되었는지 우선 확인
- 새 변경으로 발생한 회귀(regression) 점검
