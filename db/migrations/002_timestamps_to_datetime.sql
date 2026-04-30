-- 모여락 timestamp 컬럼 BIGINT(unix ms) → DATETIME(3) 변환
-- 이 SQL은 schema_migrations 추적으로 1회만 실행됨을 전제 (반복 실행 시 컬럼 부재로 실패).
-- ALTER는 MySQL에서 자동 커밋이라 트랜잭션 보호 불가 — 그래서 단일-실행 보장이 필수.

-- ── events 테이블 ────────────────────────────────────────
ALTER TABLE events
  ADD COLUMN created_at_dt DATETIME(3) NULL AFTER created_at,
  ADD COLUMN updated_at_dt DATETIME(3) NULL AFTER updated_at;

UPDATE events
SET created_at_dt = FROM_UNIXTIME(created_at / 1000),
    updated_at_dt = FROM_UNIXTIME(updated_at / 1000);

ALTER TABLE events
  DROP INDEX idx_created_at,
  DROP COLUMN created_at,
  DROP COLUMN updated_at,
  CHANGE COLUMN created_at_dt created_at DATETIME(3) NOT NULL,
  CHANGE COLUMN updated_at_dt updated_at DATETIME(3) NOT NULL,
  ADD INDEX idx_created_at (created_at);

-- ── responses 테이블 ─────────────────────────────────────
ALTER TABLE responses
  ADD COLUMN submitted_at_dt DATETIME(3) NULL AFTER submitted_at,
  ADD COLUMN updated_at_dt DATETIME(3) NULL AFTER updated_at;

UPDATE responses
SET submitted_at_dt = FROM_UNIXTIME(submitted_at / 1000),
    updated_at_dt = FROM_UNIXTIME(updated_at / 1000);

ALTER TABLE responses
  DROP COLUMN submitted_at,
  DROP COLUMN updated_at,
  CHANGE COLUMN submitted_at_dt submitted_at DATETIME(3) NOT NULL,
  CHANGE COLUMN updated_at_dt updated_at DATETIME(3) NOT NULL;
