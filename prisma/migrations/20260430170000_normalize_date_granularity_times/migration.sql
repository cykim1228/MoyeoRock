-- 'date' granularity 이벤트의 시간 범위를 (timeStart=0, timeEnd=1)로 보정.
-- 기존 'date' 이벤트가 (0, 24)로 저장되어 있어 expandHours(0, 24)가 각 날짜에 24슬롯을 active로 만들고,
-- 점수 동점 시 정렬(date asc, hour asc)이 첫날의 0/1/2시를 1·2·3순위로 독점하던 버그 수정.
-- 'hour' granularity 이벤트는 영향 없음.
UPDATE "events" SET "time_end" = 1 WHERE "granularity" = 'date' AND "time_end" <> 1;
UPDATE "events" SET "time_start" = 0 WHERE "granularity" = 'date' AND "time_start" <> 0;
