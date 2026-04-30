---
name: moyeolock-build
description: 모여락 서비스를 기획→디자인→개발→검증의 파이프라인으로 만들거나, 기존 산출물을 부분 수정/재실행한다. 모여락 빌드, 모여락 만들어줘, 모여락 수정, 약속 서비스 만들어줘, 모여락 페이지 다시 그려줘, 로고 다시 만들어줘 등 모여락 관련 모든 작업 요청 시 반드시 트리거. 단순 질문 외에는 우회하지 말 것.
---

# 모여락 빌드 오케스트레이터

PM → Designer → Dev → QA 파이프라인으로 모여락 서비스를 빌드하거나 부분 수정한다. 에이전트 팀 모드로 실행한다.

## Phase 0: 컨텍스트 확인 (실행 모드 결정)

작업 시작 전 다음을 확인하여 실행 모드를 결정한다:

| 상황 | 모드 | 동작 |
|------|------|------|
| `_workspace/`가 비어있고 `app/` 미존재 | **초기 빌드** | Phase 1부터 전체 실행 |
| 기존 산출물 존재 + 사용자가 부분 수정 요청 ("로고만 다시", "랜딩 색만") | **부분 재실행** | 해당 에이전트만 호출, QA 재검증 |
| 기존 산출물 존재 + 사용자가 새 요구 (피처 추가, 흐름 변경) | **증분 빌드** | PM부터 다시 흐르되 기존 산출물을 입력으로 활용 |

확인 명령 (Next.js 코드 = 프로젝트 루트):
```bash
ls _workspace/ 2>/dev/null
ls app/ 2>/dev/null
ls db/migrations/ 2>/dev/null
```

## Phase 1: 팀 구성

```
TeamCreate(
  team_name: "moyeolock-team",
  members: [
    { name: "pm",       agent: "pm",       model: "opus" },
    { name: "designer", agent: "designer", model: "opus" },
    { name: "dev",      agent: "dev",      model: "opus" },
    { name: "qa",       agent: "qa",       model: "opus" },
  ]
)
```

리더(오케스트레이터)는 팀에 속하지 않으며, TaskCreate/SendMessage로 조율한다.

## Phase 2: 작업 흐름 (파이프라인)

```
PM (기획 산출물 — DB 스키마 포함)
  ↓ _workspace/01_pm_*.md 완료
Designer (브랜드/로고/토큰)
  ↓ _workspace/02_designer_*.{md,svg} 완료
Dev (Next.js + MySQL 구현, 마이그레이션 SQL 포함)
  ↓ 루트 코드 + `npm run build` 통과 (+ 자격증명 있으면 `npm run db:migrate` 통과)
QA (정합성 검증 — 3-layer 동치 + 보안 grep)
  ↓ _workspace/04_qa_report.md
[FAIL 있으면 해당 에이전트 재호출, PASS면 종료]
```

### Step 1: PM 작업
TaskCreate로 PM에게 작업 할당:
- "모여락 PRD/플로우/화면명세/데이터모델을 `_workspace/01_pm_*.md` 4개 파일로 작성. 4단계 프로세스(이벤트 만들기 → 링크 공유 → 드래그 응답 → 참여 현황). 데이터 모델은 TS 인터페이스 + DB 스키마(events/responses) + API 매핑을 함께. 핵심 가치는 '모여서 樂(즐기는) 약속'."

PM 작업 완료 신호 수신 후 → designer/dev에게 산출물 가용 알림.

### Step 2: Designer 작업
TaskCreate로 Designer에게:
- "PM 산출물(`_workspace/01_pm_*.md`)을 읽고, 브랜드 컨셉 + 로고 SVG 3종 + 디자인 토큰 + 컴포넌트 가이드를 `_workspace/02_designer_*.{md,svg}`로 작성. 이름 '모여 + 樂'의 즐거움을 로고에 반영. **자물쇠/Lock 모티브는 사용 금지.**"

### Step 3: Dev 작업
TaskCreate로 Dev에게:
- "PM, Designer 산출물을 모두 읽고 **프로젝트 루트(Next.js 단일 프로젝트)**에 App Router + TS + Tailwind + mysql2 구현. `MTVS_DB`만 사용하며 다른 DB명 하드코딩 금지. `db/migrations/00X_*.sql` + `scripts/migrate.ts` 포함. bcrypt 해시 비밀번호. `npm run build` 통과 후 완료 신호. 자격증명이 있으면 `npm run db:migrate`도 통과."

### Step 4: QA 작업
TaskCreate로 QA에게:
- "PM/Designer/Dev 산출물 전부를 교차 비교 (3-layer 동치 + 보안 grep + 빌드). `_workspace/04_qa_report.md`로 리포트. FAIL 항목이 있으면 SendMessage로 책임 에이전트에게 알리고 수정 후 재검증."

## Phase 3: FAIL 처리 루프

QA가 FAIL을 보고하면:
1. 리더가 해당 에이전트(pm/designer/dev)에게 TaskCreate로 수정 작업 할당
2. 수정 완료 후 QA 재검증 요청
3. 모든 FAIL이 PASS될 때까지 반복 (최대 3회, 그 이후는 사용자에게 보고)

## 데이터 전달 프로토콜

| 전달 | 방식 |
|------|------|
| 산출물 (PM/Designer/Dev) | 파일 (`_workspace/`, 프로젝트 루트의 `app/`/`lib/`/`db/`) |
| 작업 할당 | TaskCreate (의존성 포함) |
| 완료 알림 / 질의 | SendMessage |
| QA 결과 | 파일 (`04_qa_report.md`) + SendMessage |

## 에러 핸들링

| 상황 | 대응 |
|------|------|
| 에이전트 1회 실패 | 1회 재시도 |
| 재시도도 실패 | 사용자에게 부분 결과와 실패 내용 보고, 진행 여부 확인 |
| Dev 빌드 실패 | dev가 자체 수정 후 재빌드. 3회 실패 시 사용자에게 에러 로그 제시 |
| QA FAIL 무한 루프 | 3회 수정 시도 후 사용자에게 최종 리포트 제시 |
| 사용자 요청 모호 | PM 단계에서 가정으로 채우고 가정 명시 |

## 부분 재실행 패턴

사용자가 "로고만 다시"라고 요청하면:
1. Phase 0에서 `_workspace/02_designer_logo*.svg` 존재 확인
2. designer 에이전트에게만 TaskCreate (로고만 갱신)
3. designer 완료 후 dev에게 `components/Logo.tsx` 갱신 TaskCreate
4. QA 재검증 (로고 일치 항목만 확인)

다른 부분 재실행 예시:
- "기획만 다시" → pm 단독 → 영향 받는 designer/dev/qa 순차 갱신
- "랜딩 색만 바꿔줘" → designer가 토큰만 갱신 → dev가 globals.css/tailwind.config.ts만 갱신 → QA 토큰 항목만 검증

## 테스트 시나리오

### 정상 흐름
입력: "모여락 만들어줘"
1. PM 산출물 4개 생성 (DB 스키마 포함)
2. Designer 산출물 6개 생성
3. Dev: 루트에 `app/`, `lib/`, `db/migrations/`, `scripts/migrate.ts` 생성, `npm run build` 통과
4. QA 리포트 PASS (3-layer 동치 + 보안 grep)
5. 사용자에게 완료 알림 + 실행 방법 안내:
   - `.env.local` 채우기 (`DB_HOST`, `DB_NAME=MTVS_DB`, ...)
   - `npm install && npm run db:migrate && npm run dev`

### 에러 흐름 (디자인 토큰 불일치)
1~3 정상
4. QA 리포트: FAIL-1 (tailwind.config.ts의 accent 컬러가 designer 명세와 다름)
5. 리더가 dev에게 수정 TaskCreate
6. dev 수정 → QA 재검증 → PASS
7. 사용자에게 최종 보고

### 에러 흐름 (Dev 빌드 실패)
1~2 정상
3. dev가 `npm run build` 실패 (TypeScript 에러)
4. dev가 자체 수정하여 재빌드
5. 통과 시 정상 진행, 3회 실패 시 사용자에게 에러 로그 제시

## 완료 보고 형식

```markdown
# 모여락 빌드 완료

**산출물:**
- 기획: _workspace/01_pm_*.md (4개, DB 스키마 포함)
- 디자인: _workspace/02_designer_*.{md,svg} (6개)
- 코드: 프로젝트 루트 (`app/`, `lib/`, `db/migrations/`, `scripts/migrate.ts`) — build 통과
- QA: _workspace/04_qa_report.md (PASS)

**실행 방법 (프로젝트 루트에서):**
```bash
# 1) .env.local 채우기
#    DB_HOST, DB_NAME=MTVS_DB, DB_USERNAME, DB_PASSWORD, DB_PORT, APP_SECRET
npm install
npm run db:migrate          # MTVS_DB에 events/responses 생성
npm run dev
```
http://localhost:3000 에서 확인.

**주요 화면:**
- / (랜딩)
- /new (약속 만들기 — 5단계 multi-step)
- /e/[slug] (이벤트 페이지 — 드래그 응답 + 현황)
- /e/[slug]/manage (호스트 관리)
```
