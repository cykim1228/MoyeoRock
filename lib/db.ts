import 'server-only';
import mysql from 'mysql2/promise';

// dev 모드 hot reload에서 pool이 매번 재생성되지 않도록 globalThis 캐시
declare global {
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
    database: process.env.DB_NAME,           // connection 단위 격리 — 다른 DB에 영향 없음
    waitForConnections: true,
    connectionLimit: 10,
    timezone: 'Z',
    dateStrings: true,                        // DATE 컬럼은 'YYYY-MM-DD' 문자열로 받기
    multipleStatements: false,                // SQL injection 표면 축소
    namedPlaceholders: false,
  });
}

export function getPool(): mysql.Pool {
  if (!globalThis.__mysqlPool) {
    globalThis.__mysqlPool = createPool();
  }
  return globalThis.__mysqlPool;
}

// JSON 컬럼 결과는 string일 수도, 객체일 수도 — 항상 방어적 파싱
export function parseJsonColumn<T>(v: unknown, fallback: T): T {
  if (v == null) return fallback;
  if (typeof v === 'string') {
    try {
      return JSON.parse(v) as T;
    } catch {
      return fallback;
    }
  }
  return (v as T) ?? fallback;
}
