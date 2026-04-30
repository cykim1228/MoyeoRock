---
name: nextjs-stateless-build
description: Next.js (App Router) + MySQL(mysql2) 기반의 풀스택 웹앱을 구현한다. 개발자(dev) 에이전트가 사용한다. App Router 페이지, API Routes, mysql2 connection pool, 자체 SQL 마이그레이션, 드래그 가능한 시간 그리드, 비밀번호 인증, 다중 사용자 응답 합산이 필요할 때 반드시 트리거.
---

# Next.js + MySQL(mysql2) 풀스택 빌드 스킬

기존 RDS 인스턴스의 단일 데이터베이스(`MTVS_DB`)를 사용하는 Next.js 앱을 만든다. 같은 인스턴스의 다른 DB(`SellD_DB`, `REMOVEGIF_DB`, `ReClimbing_DB`)에 절대 영향이 없도록 격리한다.

## 아키텍처

| 영역 | 선택 |
|------|------|
| ORM | **없음** — `mysql2/promise` Pool + prepared statements |
| 마이그레이션 | 자체 SQL 파일 (`db/migrations/00X_*.sql`) + `scripts/migrate.ts` |
| 비밀번호 | `bcryptjs` (salt rounds 10) |
| 입력 검증 | `zod` |
| ID 생성 | `nanoid` (slug 자동 생성) |

## 환경변수 (`.env.local`)

```
DB_HOST=...
DB_NAME=MTVS_DB
DB_USERNAME=
DB_PASSWORD=
DB_PORT=3306

APP_SECRET=...   # 쿠키 HMAC 서명용. 운영 시 변경
```

`.env.local`은 git에 커밋 금지 (`.gitignore`에 이미 포함됨).

## 디렉토리 구조

```
moyeolock/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── new/page.tsx
│   ├── e/[slug]/page.tsx
│   ├── api/
│   │   ├── events/route.ts
│   │   ├── events/[slug]/route.ts
│   │   ├── events/[slug]/access/route.ts
│   │   └── events/[slug]/responses/route.ts
│   └── globals.css
├── components/
│   ├── Logo.tsx, Button.tsx, Card.tsx, Input.tsx, Chip.tsx, Tabs.tsx, Toast.tsx, Modal.tsx
│   ├── DateRangePicker.tsx
│   ├── TimeRangePicker.tsx
│   ├── TimeGrid.tsx          # 드래그 가능
│   ├── Heatmap.tsx
│   ├── PasswordGate.tsx
│   ├── ParticipantList.tsx
│   └── BestTimeCard.tsx
├── lib/
│   ├── db.ts                 # mysql2 pool, query helpers
│   ├── types.ts
│   ├── auth.ts               # bcrypt + HMAC cookie
│   ├── slug.ts               # 검증 + 자동 생성
│   ├── dates.ts              # 날짜 펼치기, 슬롯 트리밍
│   ├── score.ts              # 최선 시간 추천
│   ├── email.ts              # 정규화 + 마스킹
│   └── validation.ts         # zod 스키마
├── db/
│   └── migrations/
│       └── 001_init.sql
├── scripts/
│   └── migrate.ts            # `npm run db:migrate`
├── .env.local                # 사용자가 채움
├── .env.example              # 위 변수 키만 (값 없음) — 커밋 OK
├── package.json
└── ...
```

## DB Pool (`lib/db.ts`)

```typescript
import 'server-only';
import mysql from 'mysql2/promise';

declare global {
  // eslint-disable-next-line no-var
  var __mysqlPool: mysql.Pool | undefined;
}

function createPool(): mysql.Pool {
  const required = ['DB_HOST', 'DB_NAME', 'DB_USERNAME', 'DB_PASSWORD', 'DB_PORT'] as const;
  for (const k of required) {
    if (!process.env[k]) throw new Error(`Missing env: ${k}`);
  }
  return mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,           // 다른 DB에 영향 가지 않게 connection 단위로 격리
    waitForConnections: true,
    connectionLimit: 10,
    timezone: 'Z',
    dateStrings: true,                        // DATE 컬럼은 'YYYY-MM-DD' string으로
    multipleStatements: false,                // SQL injection 표면 축소
    namedPlaceholders: false,
  });
}

export const pool: mysql.Pool = global.__mysqlPool ?? createPool();
if (process.env.NODE_ENV !== 'production') global.__mysqlPool = pool;
```

dev 모드 hot reload에서 pool이 매번 재생성되지 않도록 `globalThis` 캐시.

## 쿼리 패턴 (모든 입력은 prepared statement)

```typescript
// 조회
const [rows] = await pool.execute<mysql.RowDataPacket[]>(
  'SELECT * FROM events WHERE slug = ?',
  [slug]
);

// UPSERT (응답)
await pool.execute(
  `INSERT INTO responses
     (event_slug, name, email, available_slots, unavailable_slots, submitted_at, updated_at)
   VALUES (?, ?, ?, CAST(? AS JSON), CAST(? AS JSON), ?, ?)
   ON DUPLICATE KEY UPDATE
     name = VALUES(name),
     available_slots = VALUES(available_slots),
     unavailable_slots = VALUES(unavailable_slots),
     updated_at = VALUES(updated_at)`,
  [slug, name, email, JSON.stringify(available), JSON.stringify(unavailable), now, now]
);
```

JSON 컬럼은 `CAST(? AS JSON)`으로 prepared 호환 (드라이버가 string 그대로 전달).

mysql2가 JSON 컬럼 결과를 자동으로 파싱하지 않는 경우가 있으니 항상 방어적으로 처리:

```typescript
function parseJsonColumn<T>(v: unknown, fallback: T): T {
  if (typeof v === 'string') {
    try { return JSON.parse(v) as T; } catch { return fallback; }
  }
  return (v as T) ?? fallback;
}
```

## 마이그레이션 스크립트 (`scripts/migrate.ts`)

```typescript
import 'dotenv/config';
import { promises as fs } from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true,    // 마이그레이션 한정 — 운영 쿼리는 false
  });
  const dir = path.join(process.cwd(), 'db', 'migrations');
  const files = (await fs.readdir(dir)).filter(f => f.endsWith('.sql')).sort();
  for (const f of files) {
    const sql = await fs.readFile(path.join(dir, f), 'utf-8');
    if (/\b(use|create\s+database|drop\s+database)\b/i.test(sql)) {
      throw new Error(`Forbidden statement in ${f}: USE / CREATE DATABASE / DROP DATABASE`);
    }
    console.log(`[migrate] ${f}`);
    await conn.query(sql);
  }
  await conn.end();
  console.log('[migrate] done');
}
main().catch(e => { console.error(e); process.exit(1); });
```

`package.json`:
```json
{ "scripts": { "db:migrate": "tsx scripts/migrate.ts" } }
```

마이그레이션 SQL은 `USE`/`CREATE DATABASE`/`DROP DATABASE` 금지 — 다른 DB에 손대지 못하게 가드.

## API Route 핸들러 패턴

App Router (Next.js 14+) 기준:

```typescript
// app/api/events/route.ts
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { pool } from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { generateUniqueSlug, validateSlug } from '@/lib/slug';
import { CreateEventSchema } from '@/lib/validation';

export const runtime = 'nodejs';     // mysql2/bcryptjs는 Node only
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let input;
  try { input = CreateEventSchema.parse(await req.json()); }
  catch (e) {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다.' } }, { status: 400 });
  }
  // ... slug 결정 → 해시 → INSERT → 응답
}
```

**중요:** mysql2/bcryptjs/fs는 Node 런타임 전용. API Route 파일에 `export const runtime = 'nodejs';` 명시.

## 비밀번호 + 쿠키 (`lib/auth.ts`)

```typescript
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}
export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signAccessToken(slug: string, accessHash: string): string {
  const secret = process.env.APP_SECRET;
  if (!secret) throw new Error('Missing APP_SECRET');
  return crypto.createHmac('sha256', secret).update(`${slug}:${accessHash}`).digest('hex');
}
export function verifyAccessToken(token: string, slug: string, accessHash: string): boolean {
  const expected = signAccessToken(slug, accessHash);
  return token.length === expected.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}
```

## 드래그 가능한 TimeGrid

- 셀: 1시간 단위, 가로축=날짜, 세로축=시간
- Pointer Events 통합 (mouse + touch)
- 첫 셀 상태로 paint/erase 결정
- 모드 탭(가능/불가) 시 두 셋은 상호 배타
- `touch-action: none` (스크롤 충돌 방지)
- 첫 열 sticky (시간 라벨)

```tsx
const onPointerDown = (slot: SlotKey, e: React.PointerEvent) => {
  e.currentTarget.setPointerCapture(e.pointerId);
  paintMode.current = current.has(slot) ? 'erase' : 'paint';
  apply(slot);
};
const onPointerEnter = (slot: SlotKey) => {
  if (!isDraggingRef.current) return;
  apply(slot);
};
```

## 디자인 토큰 적용

`app/globals.css`의 `@theme {}` (Tailwind v4) 블록에 designer 토큰을 그대로 옮긴다. hex 한 글자도 변경 금지. designer가 v3 형식으로 줬다면 v4 `@theme {}` 변환만 수행.

로고 SVG 3종은 `components/Logo.tsx`에서 `variant: 'full' | 'mono' | 'mark'` prop으로 분기.

## 검증 의무

작업 종료 직전:

```bash
cd moyeolock
npm install
npm run build
```

- 빌드 통과 + TypeScript 에러 0
- DB 연결 없이도 빌드 성공해야 함 (런타임 검증과 빌드타임 검증 분리)
- 마이그레이션 검증: `.env.local`이 채워진 환경에서 `npm run db:migrate` 1회 실행하여 테이블이 `MTVS_DB`에 생성되는지 확인. 사용자가 자격증명을 채우지 않았다면 빌드만 통과시키고 마이그레이션 실행 시도 금지.

## 보안 체크리스트

- [ ] 모든 쿼리 `pool.execute(sql, params)` (prepared)
- [ ] slug 정규식 (`^[a-zA-Z0-9_-]{3,32}$`) 강제
- [ ] 비밀번호 평문 로깅 금지
- [ ] API 응답에 비밀번호 해시 누락 (직렬화 함수 단일 진입점)
- [ ] 이메일 마스킹 (본인 외)
- [ ] 다른 DB명(`SellD_DB`, `REMOVEGIF_DB`, `ReClimbing_DB`) 어디에도 하드코딩 금지

`grep` 검증 (작업 종료 전):
```bash
cd moyeolock
grep -r "SellD_DB\|REMOVEGIF_DB\|ReClimbing_DB" --exclude-dir=node_modules . && echo "FAIL: forbidden DB name found" || echo "OK"
```

## 흔한 함정

- **DATE 컬럼 타입:** mysql2 기본은 JS Date 객체로 변환 → 타임존 이슈 발생. `dateStrings: true` 옵션으로 'YYYY-MM-DD' 문자열 받기.
- **JSON 컬럼:** 결과가 string일 수도 객체일 수도 — 항상 방어적 파싱.
- **Edge runtime:** API Route 기본은 Node — 명시 안 해도 되나, 실수 방지로 `runtime = 'nodejs'` 적기.
- **dynamic route + cookies:** `cookies()` 사용하는 라우트는 `dynamic = 'force-dynamic'`.
- **빌드 시 DB 연결 시도:** Server Component에서 top-level에 DB 호출 금지. 함수 안에서만 호출.
- **multipleStatements: true 위험성:** 운영 pool은 false로 둘 것. 마이그레이션 스크립트만 별도 connection에서 true.
