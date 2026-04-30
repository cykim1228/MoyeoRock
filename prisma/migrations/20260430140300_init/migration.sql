-- CreateTable
CREATE TABLE "events" (
    "slug" VARCHAR(32) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "date_start" DATE NOT NULL,
    "date_end" DATE NOT NULL,
    "excluded_dates" JSONB NOT NULL,
    "time_start" SMALLINT NOT NULL,
    "time_end" SMALLINT NOT NULL,
    "access_password_hash" VARCHAR(60),
    "admin_password_hash" VARCHAR(60) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "responses" (
    "id" BIGSERIAL NOT NULL,
    "event_slug" VARCHAR(32) NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "available_slots" JSONB NOT NULL,
    "unavailable_slots" JSONB NOT NULL,
    "submitted_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "responses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "events_created_at_idx" ON "events"("created_at");

-- CreateIndex
CREATE INDEX "responses_event_slug_idx" ON "responses"("event_slug");

-- CreateIndex
CREATE UNIQUE INDEX "responses_event_slug_email_key" ON "responses"("event_slug", "email");

-- AddForeignKey
ALTER TABLE "responses" ADD CONSTRAINT "responses_event_slug_fkey" FOREIGN KEY ("event_slug") REFERENCES "events"("slug") ON DELETE CASCADE ON UPDATE CASCADE;
