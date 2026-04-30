'use client';
import * as React from 'react';
import { Button } from './Button';

interface ShareFallbackModalProps {
  open: boolean;
  url: string;
  onClose: () => void;
  onRetry?: () => void;
}

/**
 * §39 ShareFallbackModal — 공유 4단계 fallback 마지막 단계
 * readonly input(자동 selectAll) + "닫기"(Ghost) + "다시 시도"(Primary)
 */
export function ShareFallbackModal({
  open,
  url,
  onClose,
  onRetry,
}: ShareFallbackModalProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    // 모달 등장 후 약간의 delay 뒤 input 포커스 + selectAll
    const t = window.setTimeout(() => {
      const el = inputRef.current;
      if (el) {
        el.focus();
        el.select();
      }
    }, 100);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(t);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="직접 복사해주세요"
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: 'var(--color-overlay)' }}
      onClick={onClose}
    >
      <div
        className="bg-surface rounded-[28px] shadow-lg p-6 w-[min(440px,90vw)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold text-fg">직접 복사해주세요</h2>
        <p className="mt-3 text-sm text-fg-soft">
          링크가 자동으로 복사되지 않았어요. 아래 주소를 직접 복사해주세요.
        </p>
        <input
          ref={inputRef}
          type="text"
          readOnly
          value={url}
          aria-label="이벤트 공유 링크"
          onClick={(e) => (e.currentTarget as HTMLInputElement).select()}
          onFocus={(e) => (e.currentTarget as HTMLInputElement).select()}
          className="mt-4 w-full h-12 rounded-md border border-border bg-surface px-3 text-base text-fg font-mono"
          style={{ overflowX: 'auto' }}
        />
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            닫기
          </Button>
          {onRetry && (
            <Button
              onClick={() => {
                onClose();
                onRetry();
              }}
            >
              다시 시도
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default ShareFallbackModal;
