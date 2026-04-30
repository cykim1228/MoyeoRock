'use client';
import * as React from 'react';

interface ModeSwitchModalProps {
  open: boolean;
  /** "그대로" — 모달 닫고 기존 모드 유지 */
  onCancel: () => void;
  /** "비우고 바꾸기" — 현재 모드 슬롯 초기화 + ModeSelector로 이동 */
  onConfirm: () => void;
}

export function ModeSwitchModal({ open, onCancel, onConfirm }: ModeSwitchModalProps) {
  const cancelRef = React.useRef<HTMLButtonElement | null>(null);
  const headingId = React.useId();
  const descId = React.useId();

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey);
    // 안전한 기본값: "그대로"에 포커스
    requestAnimationFrame(() => cancelRef.current?.focus());
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      aria-describedby={descId}
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: 'var(--color-overlay)' }}
      onClick={onCancel}
    >
      <div
        className="bg-surface rounded-[28px] shadow-lg p-6 w-[min(440px,90vw)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={headingId} className="text-xl font-bold text-fg">
          모드를 바꿀까요?
        </h2>
        <p id={descId} className="mt-3 text-base text-fg-soft">
          모드를 바꾸면 지금까지 표시한 시간은 비워져요. 계속할까요?
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="h-11 px-4 rounded-md text-base font-semibold text-fg-soft hover:bg-surface-sunken hover:text-fg transition-colors"
          >
            그대로
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-11 px-5 rounded-md inline-flex items-center justify-center text-base font-semibold bg-primary text-surface hover:bg-primary-hover active:bg-primary-pressed shadow-sm"
          >
            비우고 바꾸기
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModeSwitchModal;
