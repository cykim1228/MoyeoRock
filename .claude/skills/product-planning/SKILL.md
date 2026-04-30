---
name: product-planning
description: 모여락 같은 경량 웹 서비스의 제품 기획서, 사용자 플로우, 화면 명세, 데이터 모델을 체계적으로 작성한다. 기획자(pm) 에이전트가 사용한다. PM 산출물(_workspace/01_pm_*.md)을 만들거나 수정할 때 반드시 사용할 것. PRD/플로우/화면명세/데이터모델 작성 요청 시 트리거.
---

# Product Planning 스킬

DB 없는 웹 서비스의 제품 기획 산출물을 작성한다. 4종 산출물로 구성하며, 각각 명확한 역할을 가진다.

## 산출물 구조

| 파일 | 역할 |
|------|------|
| `01_pm_prd.md` | 제품 한 줄 정의, 타겟, 핵심 가치, 가정/제약, 기능 목록 (P0/P1) |
| `01_pm_flow.md` | 사용자 플로우 (Mermaid) — 호스트/참여자 두 시나리오 |
| `01_pm_screens.md` | 화면별 명세 — 목적, 표시 데이터, 액션, 상태 전이 |
| `01_pm_data-model.md` | 데이터 구조 — 인터페이스 정의, URL/localStorage 매핑 |

## PRD 템플릿

```markdown
# 모여락 PRD

## 한 줄 정의
{한 문장으로 무엇인지}

## 타겟
{누구를 위한 서비스인지}

## 핵심 가치
- {가치 1}
- {가치 2}

## 가정 (Assumptions)
- {DB 없는 제약을 어떻게 우회하는지}
- {참여 인원 상한 등}

## 기능 — P0 (MVP)
- [ ] {기능 1}
- [ ] {기능 2}

## 기능 — P1 (확장)
- [ ] {기능}

## 비범위 (Out of scope)
- {하지 않을 것 명시}
```

## 화면 명세 템플릿

각 화면마다:

```markdown
### 화면: {이름} (`/path`)

**목적:** {한 줄}

**표시 데이터:**
- {필드명}: {출처(URL hash / localStorage / 정적)}

**액션:**
- {버튼/입력}: {동작} → {결과 화면 또는 상태 변경}

**상태 전이:**
- 초기: {기본}
- {조건}: {변경된 상태}

**엣지 케이스:**
- {URL hash가 깨졌을 때}
- {localStorage 차단 시}
```

## 데이터 모델 작성 원칙

1. **TypeScript 인터페이스 형태로** — dev가 그대로 `lib/types.ts`에 옮길 수 있게
2. **각 필드의 저장 위치 명시** — URL hash / localStorage / 휘발성
3. **인코딩 방식 명시** — base64url(JSON) 등

```typescript
// URL hash로 공유되는 약속 정의
interface Meet {
  id: string;        // nanoid 8자
  title: string;
  location?: string;
  candidates: Candidate[];
  createdAt: number; // unix ms
}

interface Candidate {
  date: string;  // YYYY-MM-DD
  times: string[]; // HH:mm 배열
}

// localStorage(key: `moyeolock:response:${meetId}`)에 저장되는 응답
interface Response {
  name: string;
  picks: { date: string; time: string }[]; // 가능한 시간들
}
```

## 모여락 도메인 핵심 결정

기획 시 이 점들을 반드시 다룬다:

1. **약속 공유 방식** — 호스트가 만들면 URL이 나오고, 친구들에게 카톡/메시지로 보내는 흐름
2. **응답 수집 방식** — DB가 없으므로 두 옵션:
   - (A) 각자 응답을 자기 localStorage에 저장 → 직접 호스트에게 본인 결과 URL 공유
   - (B) 응답을 URL hash에 누적 인코딩 → 갱신된 URL을 호스트에게 보냄
   - 본 프로젝트는 **(A) + 호스트가 받은 응답들을 합쳐서 보는 페이지**로 단순화 권장
3. **확정(Lock) 단계** — 호스트가 "확정" 누르면 최종 시간이 URL에 박혀 공유 가능 (이름의 Lock 의미와 매칭)

## 작성 순서

1. PRD부터 작성 (한 줄 정의가 모든 것의 기준)
2. 데이터 모델 작성 (저장 매체 결정 포함)
3. 사용자 플로우 (Mermaid sequenceDiagram)
4. 화면 명세 (플로우의 각 단계를 화면으로 펼침)

순서를 지키지 않으면 화면 명세가 데이터/플로우와 어긋난다.

## 후속 수정 시

기존 파일이 있으면 변경 부분만 수정하고, 각 파일 하단에 다음을 추가:

```markdown
---
## 변경 이력
- {YYYY-MM-DD}: {무엇을 왜 바꿨는지}
```
