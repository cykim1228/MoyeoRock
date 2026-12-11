'use client';
import * as React from 'react';
import type { ResponsePublic } from '@/lib/types';
import { formatRelativeTime } from '@/lib/dates';

interface ParticipantListProps {
  responses: ResponsePublic[];
  myEmailMasked?: string;
  highlightedEmail?: string | null;
  onSelect?: (emailMasked: string | null) => void;
}

export function ParticipantList({
  responses,
  myEmailMasked,
  highlightedEmail,
  onSelect,
}: ParticipantListProps) {
  if (responses.length === 0) return null;

  return (
    <ul className="rounded-[20px] bg-surface overflow-hidden border border-border">
      {responses.map((r, i) => {
        const isMine = r.emailMasked === myEmailMasked;
        const isHighlighted = r.emailMasked === highlightedEmail;
        return (
          <li
            key={`${r.emailMasked}-${i}`}
            className={[
              'flex items-center justify-between px-4 py-3 min-h-14 transition-colors',
              i > 0 ? 'border-t border-border' : '',
              // 색상 의미 분리:
              //  - primary(주황): 본인 응답 (자기 자신 식별용 — 항상 표시)
              //  - secondary(보라): 강조한 참여자 (가능 vote 색과 충돌 없음)
              //  - hover: 옅은 surface-sunken (이전엔 secondary-soft였으나 강조와 동색이라 분리)
              //
              // 자기 자신도 클릭 가능하며 highlight 시 secondary 강조가 우선 표시되어
              // "내 응답이 어떻게 보이는지" 본인이 직접 확인할 수 있도록 함.
              // "나" 뱃지로 본인 식별은 유지.
              isHighlighted
                ? 'bg-secondary-soft border-l-4 border-l-secondary'
                : isMine
                  ? 'bg-primary-soft border-l-4 border-l-primary'
                  : 'hover:bg-surface-sunken',
            ].join(' ')}
          >
            <button
              type="button"
              onClick={() => onSelect?.(isHighlighted ? null : r.emailMasked)}
              className="flex-1 text-left flex items-center gap-2 flex-wrap"
            >
              <span className="text-base font-semibold text-fg">{r.name}</span>
              {isMine && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary text-on-primary font-semibold">
                  나
                </span>
              )}
              {/* 응답 모드 배지 — 색상 의미 분리:
                   - 가능: secondary(파랑) — 가능 vote heatmap 색(주황)과 분리해 categorical 표시
                   - 불가: surface-sunken(회색) — 중립적이고 약하게 */}
              <span
                className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                style={
                  r.mode === 'available'
                    ? {
                        background: 'var(--color-secondary-soft)',
                        color: 'var(--color-secondary)',
                      }
                    : {
                        background: 'var(--color-surface-sunken)',
                        color: 'var(--color-fg-soft)',
                      }
                }
                title={
                  r.mode === 'available'
                    ? '가능한 시간을 직접 표시한 응답'
                    : '안 되는 시간만 표시한 응답 (나머지는 자동 가능)'
                }
              >
                {r.mode === 'available' ? '가능 표시' : '불가 표시'}
              </span>
            </button>
            <span className="text-xs text-muted shrink-0">
              {formatRelativeTime(r.updatedAt)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export default ParticipantList;
