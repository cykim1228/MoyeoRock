---
name: product-planning
description: 모여락 같은 경량 웹 서비스의 제품 기획서, 사용자 플로우, 화면 명세, 데이터 모델을 체계적으로 작성한다. 기획자(pm) 에이전트가 사용한다. PM 산출물(_workspace/01_pm_*.md)을 만들거나 수정할 때 반드시 사용할 것. PRD/플로우/화면명세/데이터모델 작성 요청 시 트리거.
---

# Product Planning 스킬

Next.js + MySQL 기반 경량 웹 서비스의 제품 기획 산출물을 작성한다. 4종 산출물로 구성하며, 각각 명확한 역할을 가진다.

## 산출물 구조

| 파일 | 역할 |
|------|------|
| `01_pm_prd.md` | 제품 한 줄 정의, 타겟, 핵심 가치, 가정/제약, 기능 목록 (P0/P1) |
| `01_pm_flow.md` | 사용자 플로우 (Mermaid) — 호스트/참여자 두 시나리오 |
| `01_pm_screens.md` | 화면별 명세 — 목적, 표시 데이터, 액션, 상태 전이 |
| `01_pm_data-model.md` | 데이터 구조 — TS 인터페이스 + DB 스키마(events/responses) + API 매핑 |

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
- {RDS `MTVS_DB` 단일 DB 사용 — 다른 DB 영향 없음}
- {참여 인원 상한 등}
- {비밀번호 정책 — access(선택) / manage(필수)}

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
- {필드명}: {출처(API 엔드포인트 / 쿠키 / URL 파라미터 / 정적)}

**액션:**
- {버튼/입력}: {동작 → API 호출 / 라우팅 / 상태 변경}

**상태 전이:**
- 초기: {기본}
- {조건}: {변경된 상태}

**엣지 케이스:**
- {잘못된 슬러그 / 비밀번호 오류 / 네트워크 실패}
- {호스트 권한 없을 때 / 응답 마감 후}
```

## 데이터 모델 작성 원칙

1. **3-layer 동치성** — TypeScript 인터페이스(`lib/types.ts`) ↔ DB 스키마(`db/migrations/*.sql`) ↔ API 응답 직렬화. 셋이 같은 모양이어야 한다.
2. **민감정보 분리 명시** — 어느 필드가 클라이언트로 나가고, 어느 필드(비밀번호 해시·원본 이메일)가 서버 전용인지 명시.
3. **DDL과 인터페이스를 함께** — 컬럼 타입(`VARCHAR(60)`, `DATETIME(3)`, `JSON`)과 TS 타입(`string`, `string`, `string[]`)을 매핑.

```typescript
// lib/types.ts (클라이언트 노출 가능)
interface Event {
  slug: string;             // ^[a-zA-Z0-9_-]{3,32}$, nanoid(8) 자동 또는 사용자 지정
  name: string;
  dateStart: string;        // 'YYYY-MM-DD'
  dateEnd: string;
  excludedDates: string[];  // JSON 컬럼
  timeStart: string;        // 'HH:mm'
  timeEnd: string;
  hasAccessPassword: boolean; // 해시 자체는 클라이언트 미노출
  createdAt: string;        // ISO
}

interface ResponsePublic {
  name: string;
  emailMasked: string;       // 'a***@gmail.com'
  availableSlots: string[];  // 'YYYY-MM-DDTHH:mm'
  unavailableSlots: string[];
  updatedAt: string;
}
```

```sql
-- db/migrations/001_init.sql (서버 전용 컬럼 포함)
CREATE TABLE events (
  slug                 VARCHAR(32)  PRIMARY KEY,
  name                 VARCHAR(120) NOT NULL,
  date_start           DATE         NOT NULL,
  date_end             DATE         NOT NULL,
  excluded_dates       JSON         NOT NULL,
  time_start           CHAR(5)      NOT NULL,
  time_end             CHAR(5)      NOT NULL,
  access_password_hash CHAR(60)     NULL,    -- bcrypt, NULL이면 비공개 아님
  manage_password_hash CHAR(60)     NOT NULL,
  created_at           DATETIME(3)  NOT NULL
);

CREATE TABLE responses (
  id                BIGINT AUTO_INCREMENT PRIMARY KEY,
  event_slug        VARCHAR(32) NOT NULL,
  name              VARCHAR(60) NOT NULL,
  email             VARCHAR(254) NOT NULL,   -- 서버 전용, 마스킹 후 노출
  available_slots   JSON NOT NULL,
  unavailable_slots JSON NOT NULL,
  submitted_at      DATETIME(3) NOT NULL,
  updated_at        DATETIME(3) NOT NULL,
  UNIQUE KEY uk_event_email (event_slug, email),
  FOREIGN KEY (event_slug) REFERENCES events(slug) ON DELETE CASCADE
);
```

## 모여락 도메인 핵심 결정 (4단계 프로세스)

기획 시 이 점들을 반드시 다룬다:

1. **이벤트 만들기** — multi-step 폼(이름 → 날짜 범위/제외일 → 시간대 → 슬러그 → 비밀번호). 슬러그는 사용자 지정 우선, 충돌/검증 실패 시 nanoid(8) 자동.
2. **링크 공유** — `/e/{slug}` URL을 호스트가 카톡/메시지로 전파. access password가 설정되어 있으면 PasswordGate 통과 필요.
3. **드래그 응답** — 1시간 단위 그리드, Pointer Events 기반 드래그 다중 선택, "가능한 시간"/"안 되는 시간" 두 모드(상호 배타). 이름+이메일로 식별, 같은 (slug, email)이면 UPSERT로 수정.
4. **참여 현황** — 히트맵 + 참여자 목록 + 최선 시간 추천. 호스트만 `/e/{slug}/manage`에서 manage password로 진입.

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
