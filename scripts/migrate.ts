/**
 * 모여락 마이그레이션 러너.
 * `npm run db:migrate`
 *
 * 동작:
 *  1) DB_NAME 검증 (정규식 + 다른 서비스 DB 블랙리스트) — 실수로 다른 DB를 만들거나 건드리지 않게
 *  2) database 옵션 없이 접속하여 `CREATE DATABASE IF NOT EXISTS DB_NAME` 1회만 실행
 *  3) 그 DB로 다시 접속하여 schema_migrations 테이블 보장
 *  4) db/migrations/*.sql 을 알파벳 순으로 적용. 각 파일은:
 *     - schema_migrations에 row가 있으면 skip
 *     - row가 없으면 SQL 실행 → 성공 시 INSERT
 *  5) 안전 장치: events 테이블이 이미 존재하지만 schema_migrations에 001_init이 없으면
 *     SQL 재실행 없이 INSERT만 backfill (기존 운영 RDS 보호).
 *
 * 가드:
 *  - SQL 파일에 USE / CREATE DATABASE / DROP DATABASE 가 있으면 실행 거부
 *  - 운영 코드의 mysql2 pool은 multipleStatements=false 로 분리됨 (lib/db.ts)
 */
import { config as loadDotenv } from 'dotenv';
import { promises as fs } from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import type { RowDataPacket } from 'mysql2';

// Next.js는 .env.local 을 자동 로드하지만, 단독 Node 스크립트는 그렇지 않다.
// .env.local → .env 순으로 명시 로드한다 (.env.local 우선).
loadDotenv({ path: path.join(process.cwd(), '.env.local') });
loadDotenv();

const DB_NAME_RE = /^[a-zA-Z0-9_]{1,64}$/;
// 같은 RDS 인스턴스의 다른 서비스 DB — 모여락이 절대 만지지 않아야 한다
const FORBIDDEN_DB_NAMES = new Set([
  'mysql',
  'information_schema',
  'performance_schema',
  'sys',
  'SellD_DB',
  'REMOVEGIF_DB',
  'ReClimbing_DB',
]);

async function main() {
  const required = ['DB_HOST', 'DB_NAME', 'DB_USERNAME', 'DB_PASSWORD', 'DB_PORT'] as const;
  for (const k of required) {
    if (!process.env[k]) {
      throw new Error(`Missing env: ${k} — .env.local 을 채워주세요`);
    }
  }

  const dbName = process.env.DB_NAME!;
  if (!DB_NAME_RE.test(dbName)) {
    throw new Error(`Invalid DB_NAME: '${dbName}' — 영문/숫자/언더스코어 1~64자만 허용`);
  }
  if (FORBIDDEN_DB_NAMES.has(dbName)) {
    throw new Error(
      `DB_NAME='${dbName}' 은 시스템/타 서비스 DB라 보호되어 있습니다. ` +
        `.env.local 의 DB_NAME 을 모여락 전용 이름으로 바꿔주세요.`,
    );
  }

  // 1) DB 생성 (이미 있으면 그대로) — database 옵션 없이 접속
  const adminConn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    multipleStatements: false,
  });
  // dbName은 위에서 정규식+블랙리스트 통과 → identifier 안전 — backtick으로 감싸 식별자로 사용
  await adminConn.query(
    `CREATE DATABASE IF NOT EXISTS \`${dbName}\` ` +
      `CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await adminConn.end();
  console.log(`[migrate] ensured database '${dbName}'`);

  // 2) 그 DB로 접속하여 마이그레이션 SQL 실행
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: dbName,
    multipleStatements: true,
  });

  // 3) schema_migrations 테이블 보장
  await conn.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       filename VARCHAR(255) NOT NULL PRIMARY KEY,
       applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  );

  // 4) 첫 진입 시 backfill: events 테이블이 이미 존재 + schema_migrations에 001_init 없음
  //    → SQL 재실행 없이 INSERT만 (기존 운영 데이터 보호)
  const [eventsCheck] = await conn.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS c FROM information_schema.tables
       WHERE table_schema = ? AND table_name = 'events'`,
    [dbName],
  );
  const eventsExists = Number(eventsCheck[0]?.c ?? 0) > 0;
  if (eventsExists) {
    const [smCheck] = await conn.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS c FROM schema_migrations WHERE filename = ?`,
      ['001_init.sql'],
    );
    if (Number(smCheck[0]?.c ?? 0) === 0) {
      await conn.query(
        `INSERT INTO schema_migrations (filename) VALUES (?)`,
        ['001_init.sql'],
      );
      console.log(`[migrate] backfilled 001_init.sql (events table already existed)`);
    }
  }

  // 5) 마이그레이션 파일 알파벳순 적용
  const dir = path.join(process.cwd(), 'db', 'migrations');
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.sql')).sort();

  for (const f of files) {
    // 이미 적용됐는지 확인
    const [applied] = await conn.query<RowDataPacket[]>(
      `SELECT 1 FROM schema_migrations WHERE filename = ? LIMIT 1`,
      [f],
    );
    if (applied.length > 0) {
      console.log(`[migrate] skip ${f} (already applied)`);
      continue;
    }

    const sql = await fs.readFile(path.join(dir, f), 'utf-8');
    // 주석을 제거한 뒤에만 금지 키워드 검사 (주석 안의 "USE" 같은 단어를 오탐하지 않게)
    const stripped = sql
      .replace(/\/\*[\s\S]*?\*\//g, '') // 블록 주석 /* ... */
      .replace(/--.*$/gm, '');           // 라인 주석 -- ...
    if (/\b(use|create\s+database|drop\s+database)\b/i.test(stripped)) {
      await conn.end();
      throw new Error(`Forbidden statement in ${f}: USE / CREATE DATABASE / DROP DATABASE`);
    }

    console.log(`[migrate] applying ${f} -> ${dbName}`);
    await conn.query(sql);
    // 성공 후에만 INSERT (DDL은 자동 커밋이라 SQL 실패 시 INSERT 안 됨 → 다음 실행에서 재시도 가능)
    await conn.query(
      `INSERT INTO schema_migrations (filename) VALUES (?)`,
      [f],
    );
    console.log(`[migrate] applied ${f}`);
  }

  await conn.end();
  console.log('[migrate] done');
}

main().catch((e) => {
  console.error('[migrate] failed:', e);
  process.exit(1);
});
