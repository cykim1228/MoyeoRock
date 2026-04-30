-- 모여락 (모여 + 樂) 초기 스키마
-- 주의: USE 문장 없음. mysql2 connection의 database 옵션이 MTVS_DB로 지정되어 있다고 전제.

CREATE TABLE IF NOT EXISTS events (
  slug                  VARCHAR(32)        NOT NULL PRIMARY KEY,
  name                  VARCHAR(120)       NOT NULL,
  date_start            DATE               NOT NULL,
  date_end              DATE               NOT NULL,
  excluded_dates        JSON               NOT NULL,
  time_start            TINYINT UNSIGNED   NOT NULL,
  time_end              TINYINT UNSIGNED   NOT NULL,
  access_password_hash  VARCHAR(60)        NULL,
  admin_password_hash   VARCHAR(60)        NOT NULL,
  created_at            BIGINT UNSIGNED    NOT NULL,
  updated_at            BIGINT UNSIGNED    NOT NULL,
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS responses (
  id                    BIGINT UNSIGNED    NOT NULL AUTO_INCREMENT PRIMARY KEY,
  event_slug            VARCHAR(32)        NOT NULL,
  name                  VARCHAR(60)        NOT NULL,
  email                 VARCHAR(254)       NOT NULL,
  available_slots       JSON               NOT NULL,
  unavailable_slots     JSON               NOT NULL,
  submitted_at          BIGINT UNSIGNED    NOT NULL,
  updated_at            BIGINT UNSIGNED    NOT NULL,
  UNIQUE KEY uniq_event_user (event_slug, email),
  INDEX idx_event_slug (event_slug),
  CONSTRAINT fk_responses_event
    FOREIGN KEY (event_slug) REFERENCES events(slug) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
