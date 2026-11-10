# MoyeoRock — 모여樂 프로젝트

친구들과의 약속을 잡는 경량 웹 서비스. **모여 + 樂(즐길 락)** — 모여서 즐기는 약속.

**기술:** Next.js (App Router) + TypeScript + Tailwind + MySQL (기존 RDS의 `MTVS_DB`). 클라이언트는 `mysql2` (Promise API), 마이그레이션은 자체 SQL 스크립트.

**핵심 프로세스 (4단계):**
1. **이벤트 만들기** — 이름, 날짜 범위(시작/종료, 제외 가능), 시간대(시작/종료), 링크 슬러그(custom or auto), 비밀번호(접근 optional, 관리 required)
2. **링크 공유** — 생성된 링크를 친구들에게 전달
3. **드래그로 시간 선택** — 1시간 단위 그리드, 드래그 다중 선택, "가능한 시간"/"안 되는 시간" 두 모드, 이름+이메일로 응답(같은 이름+이메일이면 수정)
4. **참여 현황 보기** — 히트맵 색상, 참여자 목록, 최선의 약속 시간 추천

## 하네스: 모여락 빌드

**목표:** 기획→디자인→개발→QA 파이프라인으로 모여락 서비스를 빌드하고, 부분 수정/증분 빌드를 지원한다.

**에이전트 팀:**
| 에이전트 | 역할 |
|---------|------|
| `pm` | 기획 — PRD, 사용자 플로우, 화면 명세, 데이터 모델 |
| `designer` | 디자인 — 로고 SVG, 컬러/타이포 토큰, 컴포넌트 가이드 |
| `dev` | 개발 — Next.js 구현, URL/localStorage 상태 관리 |
| `qa` | 검증 — PM↔Designer↔Dev 경계면 정합성 교차 비교 |

**스킬:**
| 스킬 | 용도 | 사용 에이전트 |
|------|------|-------------|
| `product-planning` | PRD/플로우/화면 명세/데이터 모델 작성 | pm |
| `brand-design` | 로고 SVG, 디자인 토큰, 컴포넌트 가이드 | designer |
| `nextjs-stateless-build` | DB 없는 Next.js 앱 구현 (URL hash + localStorage) | dev |
| `integration-qa` | 기획↔디자인↔코드 경계면 정합성 검증 | qa |
| `moyeolock-build` | **오케스트레이터** — 위 에이전트 팀 조율 | (리더) |

**실행 규칙:**
- 모여락 관련 작업 (빌드, 수정, 부분 재실행) 요청 시 **반드시 `moyeolock-build` 스킬을 통해 에이전트 팀으로 처리**
- 단순 질문/현황 확인은 에이전트 팀 없이 직접 응답 가능
- 모든 에이전트는 `model: "opus"` 사용
- 산출물 위치:
  - 기획/디자인 중간 산출물: `_workspace/` (gitignore 처리, 로컬 보관)
  - 코드: 프로젝트 루트 (Next.js 단일 프로젝트)
  - QA 리포트: `_workspace/04_qa_report.md`

**디렉토리 구조 (재구조화 완료 — Next.js 코드가 루트):**
```
MoyeoLock/                          # 로컬 폴더명. 깃 레포는 MoyeoRock으로 푸시
├── README.md                       # 프로젝트 소개 + 셋업 가이드 (깃에 노출)
├── CLAUDE.md                       # 이 파일 — 하네스 컨텍스트
├── .gitignore                      # _workspace, .env.local, node_modules 등 제외
├── .env.example                    # 환경변수 템플릿
├── .env.local                      # 사용자가 직접 채움 (gitignore)
├── package.json                    # name: moyeorock
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
├── eslint.config.mjs
├── app/                            # Next.js App Router
│   ├── layout.tsx
│   ├── page.tsx                    # 랜딩
│   ├── new/page.tsx                # 약속 만들기 (5단계 multi-step)
│   ├── e/[slug]/page.tsx           # 이벤트 페이지
│   ├── e/[slug]/manage/page.tsx    # 호스트 관리
│   └── api/events/...              # REST API
├── components/                     # React 컴포넌트 (Wordmark, MetaChip, Calendar, TimeGrid 등)
│   └── new-flow/                   # multi-step 폼 전용
├── lib/                            # 도메인 유틸 (db, auth, repo, types, validation, ...)
├── db/migrations/                  # *.sql 마이그레이션 (schema_migrations 추적)
├── scripts/migrate.ts              # `npm run db:migrate` 러너
├── public/
├── .claude/                        # 하네스 정의
│   ├── launch.json
│   ├── agents/                     # pm.md, designer.md, dev.md, qa.md
│   └── skills/                     # product-planning, brand-design, nextjs-stateless-build, integration-qa, moyeolock-build
└── _workspace/                     # PM/Designer/QA 중간 산출물 (gitignore)
```

**도메인 핵심 결정:**
- DB: MySQL `MTVS_DB` (기존 RDS 인스턴스에 `SellD_DB`, `REMOVEGIF_DB`, `ReClimbing_DB` 등과 함께 존재). **다른 DB에 절대 영향 주지 않음** — connection의 `database` 옵션을 환경변수 `DB_NAME`으로만 지정, 코드/마이그레이션에 다른 DB명 하드코딩 금지.
- 환경변수 (`.env.local`): `DB_HOST`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `DB_PORT` (사용자가 직접 채움)
- 스키마: `events` 테이블 + `responses` 테이블 (FK `event_slug`, `ON DELETE CASCADE`). 응답 식별은 `(event_slug, email)` UNIQUE.
- 마이그레이션: `db/migrations/*.sql` + `npm run db:migrate` 스크립트 (`schema_migrations` 추적, 적용된 SQL은 skip)
- 비밀번호: bcrypt 해시 저장 (60자 컬럼). 평문 저장 금지.
- 응답 직렬화 시 비밀번호 해시/원본 이메일은 클라이언트로 보내지 않음 (이메일은 마스킹)
- 링크 슬러그: 사용자 지정 우선, 충돌/공백/검증 실패 시 nanoid(8) 자동 생성

**변경 이력:**
| 날짜 | 변경 내용 | 대상 | 사유 |
|------|----------|------|------|
| 2026-04-30 | 초기 하네스 구성 (에이전트 4 + 스킬 5) | 전체 | 신규 프로젝트 시작 |
| 2026-04-30 | 이름 의미 단일화 (樂만), 프로세스 전면 재정의, API Routes 도입 | 전체 재빌드 | 다중 참여자 응답 공유 + 드래그 시간 선택 + 비밀번호 인증 요구로 클라이언트 단독 불가 |
| 2026-04-30 | JSON 파일 영속화 → MySQL RDS(`MTVS_DB`) + mysql2로 변경 | PM 데이터 모델, 구현 스킬, Dev 코드 | 기존 운영 RDS 재사용으로 인프라 단순화 + 동시성/백업 견고화 |
| 2026-04-30 | timestamp 컬럼 BIGINT(unix ms) → DATETIME(3) + `schema_migrations` 추적 도입 | DB 스키마, repo, serialize | RDS 콘솔 가독성 개선 + 향후 마이그레이션 멱등성 |
| 2026-04-30 | 폴더 재구조화 (Next.js 코드 루트로 이동) + 레포 이름 MoyeoRock | 전체 | 깃허브 푸시 준비 |
| 2026-04-30 | 하네스 드리프트 9건 동기화 | agents/{dev,qa,designer}.md + skills/{product-planning,integration-qa,moyeolock-build} | 정의 파일이 옛 가정(URL hash, `moyeolock/` 하위, 자물쇠 모티브, 3화면)에 머물러 있어 MySQL/루트/4단계/5화면/樂-only 최신 컨텍스트로 일치화 |
| 2026-04-30 | 백엔드 mysql2(RDS MTVS_DB) → Prisma Postgres (Vercel Marketplace 무료) 전환 | package.json, prisma/, lib/{db→prisma,repo}.ts, .env.example, db/, scripts/ | 다른 서비스가 사용 중인 RDS 인바운드 정책 변경 부담 회피 + Vercel과 같은 region 통합으로 latency/관리 단순화 |
| 2026-04-30 | 이벤트 참여 페이지 데스크톱 가운데 정렬 + 단계별 카드 레이아웃 폴리싱 | app/e/[slug]/page.tsx | 데스크톱 좌측 쏠림 + 시각 위계 부족 피드백 |
| 2026-04-30 | 메인 hero 카피("함께 모여서 즐기자!") + 푸터 슬로건/copyright 변경 + 메인/푸터/헤더 비주얼 폴리싱 | app/page.tsx, components/GlobalHeader.tsx, components/GlobalFooter.tsx | 사용자 톤앤매너 피드백 ("즐거움" 강조) + 운영자 명의 정정 |
| 2026-04-30 | 응답에 mode 컬럼 추가 + 'unavailable' 모드 자동 가능 보정 + 가능/불가 양쪽 직관 UI | prisma/, lib/{types,validation,repo,serialize,score}.ts, app/e/[slug]/page.tsx, components/{TimeGrid,ModeSelector,ParticipantList,Heatmap}.tsx | 안 되는 시간만 표시 모드의 가능 vote가 점수에 반영되지 않던 도메인 누락 + 사용자 멘탈 모델 정합 |
| 2026-05-01 | 이벤트 granularity('hour'\|'date') 추가 (날짜만 모드) + 참여자 강조 색을 secondary 계열로 분리 | prisma/, lib/{types,validation,repo,serialize}.ts, app/new/, app/e/[slug]/, components/{TimeGrid,Heatmap,ParticipantList,BestTimeCard,CellTooltip,new-flow}/* | 시간대 무관 날짜 약속 수요 + 가능 vote 색(주황)과 강조 색의 시각 충돌 분리 |
| 2026-04-30 | 참여자 강조 시 가능 셀 색칠 + 불가 셀 빗금 표시, 자기 자신도 강조 선택 가능 | components/{Heatmap,ParticipantList}.tsx, app/globals.css | 강조 대상자의 응답 전체(가능/불가)가 보여야 의미가 분명. 자기 자신도 본인 응답 시각 확인 수요 |
| 2026-04-30 | 참여자 강조 시 모드 대칭 (available/unavailable 모두 색칠+빗금) + 강조 중 기존 vote 색 숨김 | components/Heatmap.tsx | 강조 시각 일관성 + 한 사람 응답에 집중되도록 다른 응답 시각 차폐 |
| 2026-04-30 | 'date' granularity 이벤트의 timeEnd 를 24→1 로 정규화하여 첫날 24시간이 1·2·3순위를 독점하던 집계 버그 수정 | lib/validation.ts, lib/repo.ts, prisma/migrations/ | granularity='date' 이벤트가 timeEnd=24 로 저장되어 expandHours 가 각 날짜에 24슬롯을 active 로 만들면서 점수 동점 시 정렬이 첫날 0/1/2시로 모임 |
| 2026-04-30 | TimeGrid/Heatmap 하단에 항시 보이는 가로 스크롤바 추가 — 모바일에서 우측 잘림 영역으로 스크롤 시 의도치 않게 셀이 선택되던 문제 완화 | components/{TimeGrid,Heatmap}.tsx, app/globals.css | 모바일 paint 영역과 스크롤 영역 분리 + 스크롤 단서 시각화 |
| 2026-04-30 | 응답 모드 완전 대칭 — 'available' 응답자의 (active − availableSlots) 도 자동 불가로 집계. 스크롤바 디자인 폴리싱 | lib/score.ts, components/ModeSelector.tsx, app/e/[slug]/page.tsx, app/globals.css | 두 모드의 의미가 대칭이어야 한다는 사용자 멘탈 모델 정합 + 스크롤바 톤다운 |
| 2026-04-30 | 스크롤바 두께 확대(8→14px) + 모여락 톤 그라데이션 디자인 — 모바일 터치 친화 | app/globals.css | 모바일에서 손가락으로 스크롤바 잡기 어려운 문제 + 시각 정돈 |
| 2026-04-30 | TimeGrid/Heatmap 좌우 스크롤 이동 버튼 + edge fade 추가 — 모바일에서 시스템 스크롤바 두께 변경이 OS 차원에서 막히는 한계 우회 | components/TimeGrid.tsx, components/Heatmap.tsx, components/HorizontalScrollOverlay.tsx (신규) | iOS/Android 네이티브 스크롤바 커스터마이징 무시로 모바일에서 스크롤 단서 부족 |
| 2026-04-30 | HorizontalScrollOverlay 좌우 버튼을 원형 floating → 그리드 전체 높이 세로 스트립으로 확장 | components/HorizontalScrollOverlay.tsx | 모바일 터치 타겟 확대 + 시각 단서 강화 |
| 2026-11-10 | 이벤트 날짜 범위 상한 31일 → 60일 (MAX_RANGE_DAYS 상수로 일원화) | lib/validation.ts, app/api/events/*, app/new/page.tsx, components/{DateRangePicker,new-flow/Step2Dates}.tsx | 두 달에 걸친 일정 조율 수요 |
