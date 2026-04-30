import * as React from 'react';
import type { SlotStat } from '@/lib/score';
import { formatDateLabel, formatHourLabel } from '@/lib/dates';
import type { Granularity } from '@/lib/types';

interface BestTimeCardProps {
  best: SlotStat[]; // 1~3개. 비어있으면 빈 상태 표시.
  /** 'date' granularity 이벤트는 시간 라벨을 숨김 */
  granularity?: Granularity;
}

function formatSlotLabel(date: string, hour: number, isDateMode: boolean): string {
  if (isDateMode) return formatDateLabel(date);
  return `${formatDateLabel(date)} ${formatHourLabel(hour)}`;
}

export function BestTimeCard({ best, granularity = 'hour' }: BestTimeCardProps) {
  const isDateMode = granularity === 'date';
  if (best.length === 0) {
    return (
      <div className="rounded-[20px] bg-surface-sunken border border-border p-6 text-fg-soft text-base">
        아직 추천할 만한 {isDateMode ? '날짜' : '시간'}이 없어요. 응답을 더 모아보세요.
      </div>
    );
  }

  const [main, ...rest] = best;

  return (
    <div className="flex flex-col gap-3">
      {main && (
        <article className="rounded-[28px] bg-primary-soft border-2 border-primary p-6 shadow-md flex flex-col gap-2">
          <span className="self-start inline-flex items-center gap-1 text-sm font-bold px-3 py-1 rounded-full bg-accent text-fg">
            <span aria-hidden>★</span>1순위
          </span>
          <div className="text-2xl font-bold text-primary leading-tight">
            {formatSlotLabel(main.date, main.hour, isDateMode)}
          </div>
          <div className="text-sm text-fg-soft">
            가능 <span className="text-primary font-bold">{main.available}명</span>
            {main.unavailable > 0 && (
              <> / 불가 <span className="text-danger font-bold">{main.unavailable}명</span></>
            )}
          </div>
          <div className="text-xs text-muted">점수 {main.score.toFixed(1)}</div>
        </article>
      )}

      {rest.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {rest.map((s, i) => (
            <article
              key={s.slot}
              className="rounded-[20px] bg-surface border border-border p-4 shadow-sm flex flex-col gap-1"
            >
              <span className="self-start inline-block text-xs font-bold px-2 py-0.5 rounded-full bg-secondary-soft text-secondary">
                {i + 2}순위
              </span>
              <div className="text-xl font-bold text-fg">
                {formatSlotLabel(s.date, s.hour, isDateMode)}
              </div>
              <div className="text-sm text-fg-soft">
                가능 {s.available}명
                {s.unavailable > 0 && <> / 불가 {s.unavailable}명</>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default BestTimeCard;
