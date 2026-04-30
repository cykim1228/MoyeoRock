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
              isMine
                ? 'bg-primary-soft border-l-4 border-l-primary'
                : isHighlighted
                  ? 'bg-accent-soft border-l-4 border-l-accent'
                  : 'hover:bg-secondary-soft',
            ].join(' ')}
          >
            <button
              type="button"
              onClick={() => onSelect?.(isHighlighted ? null : r.emailMasked)}
              className="flex-1 text-left flex items-center gap-2"
            >
              <span className="text-base font-semibold text-fg">{r.name}</span>
              {isMine && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary text-surface font-semibold">
                  나
                </span>
              )}
            </button>
            <span className="text-xs text-muted">
              {formatRelativeTime(r.updatedAt)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export default ParticipantList;
