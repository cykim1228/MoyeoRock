# MoyeoRock — 모여樂

친구들과 가능한 시간을 모아 함께 즐길 약속을 잡는, 가입 없는 경량 약속 조율 웹 서비스.

**모여 + 樂(즐길 락)** — 함께 모여서 즐거운 시간을 만든다.

## 기술 스택

- Next.js (App Router) + TypeScript + Tailwind CSS v4
- MySQL (`mysql2/promise` Pool, prepared statements)
- 비밀번호: `bcryptjs` / 검증: `zod` / ID: `nanoid`
- 자체 SQL 마이그레이션 (`db/migrations/*.sql` + `npm run db:migrate`, `schema_migrations` 추적)

## 시작하기

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경변수 설정

`.env.example`을 복사해 `.env.local`을 만든 뒤 값을 채워주세요. `.env.local`은 git에 커밋되지 않습니다.

```
DB_HOST=...
DB_PORT=3306
DB_NAME=MTVS_DB
DB_USERNAME=...
DB_PASSWORD=...
APP_SECRET=<랜덤 32자 이상>
```

> **다른 DB 보호:** 같은 RDS 인스턴스에 있는 다른 데이터베이스에는 절대 영향이 없도록, mysql2 connection의 `database` 옵션을 `DB_NAME`으로만 지정합니다. 마이그레이션 SQL에는 `USE` / `CREATE DATABASE` / `DROP DATABASE` 문장을 쓸 수 없으며 스크립트가 거부합니다. `DB_NAME`이 다른 서비스 DB와 일치하면 마이그레이션이 차단됩니다.

### 3. 마이그레이션

```bash
npm run db:migrate
```

`DB_NAME` 데이터베이스가 없으면 자동 생성됩니다. `events` / `responses` / `schema_migrations` 테이블이 생성되며, 이미 적용된 마이그레이션은 자동으로 건너뜁니다.

### 4. 개발 서버

```bash
npm run dev
```

→ http://localhost:3000

### 5. 프로덕션 빌드

```bash
npm run build
npm start
```

DB 연결 없이도 빌드는 통과합니다(런타임 검증).

## 화면 구조

| 라우트 | 화면 |
|--------|------|
| `/` | 랜딩 |
| `/new?step=1~5` | 약속 만들기 (5단계 multi-step) |
| `/e/[slug]` | 이벤트 페이지 — 참여하기 / 참여 현황 |
| `/e/[slug]/manage` | 호스트 관리 (수정/삭제) |

## API

| 메서드 | 경로 | 동작 |
|--------|------|------|
| POST | `/api/events` | 이벤트 생성 |
| GET | `/api/events/[slug]` | 이벤트 + 응답 조회 |
| PATCH | `/api/events/[slug]` | 메타 수정 (관리비번 검증) |
| DELETE | `/api/events/[slug]` | 이벤트 삭제 (관리비번 검증) |
| POST | `/api/events/[slug]/access` | 접근 비번 검증 → 쿠키 발급 |
| POST | `/api/events/[slug]/responses` | 응답 UPSERT (이메일 키) |

## 데이터 모델

| 테이블 | 핵심 컬럼 |
|--------|----------|
| `events` | `slug` (PK), `name`, `date_start/end` (DATE), `excluded_dates` (JSON), `time_start/end`, `access_password_hash` (NULL 허용), `admin_password_hash`, `created_at/updated_at` (DATETIME(3)) |
| `responses` | `id`, `event_slug` (FK CASCADE), `name`, `email` (정규화), `available_slots` (JSON), `unavailable_slots` (JSON), `submitted_at/updated_at` (DATETIME(3)). UNIQUE (`event_slug`, `email`) |

응답은 `(event_slug, email)` UPSERT로 누적/수정됩니다. 같은 이벤트에서 같은 이메일은 하나의 행만 존재.

## 만든 사람

심야게임방 © 2026
