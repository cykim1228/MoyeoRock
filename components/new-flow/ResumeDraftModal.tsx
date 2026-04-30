'use client';
import * as React from 'react';

interface ResumeDraftModalProps {
  open: boolean;
  onResume: () => void;
  onDiscard: () => void;
}

export function ResumeDraftModal({
  open,
  onResume,
  onDiscard,
}: ResumeDraftModalProps) {
  const resumeRef = React.useRef<HTMLButtonElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    // 진입 시 "이어서 작성" 버튼에 포커스 (기본 액션)
    const t = setTimeout(() => {
      resumeRef.current?.focus();
    }, 50);
    return () => clearTimeout(t);
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDiscard();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onDiscard]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: 'var(--color-overlay)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-draft-title"
      aria-describedby="resume-draft-desc"
      onClick={onDiscard}
    >
      <div
        className="bg-surface rounded-[28px] shadow-lg p-6 w-[min(440px,90vw)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="resume-draft-title"
          className="text-xl font-bold text-fg"
        >
          이어서 작성하시겠어요?
        </h2>
        <p
          id="resume-draft-desc"
          className="mt-3 text-base text-fg-soft"
        >
          조금 전에 작성하던 약속이 있어요. 이어서 마무리할까요?
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onDiscard}
            className="h-12 md:h-11 px-5 inline-flex items-center justify-center rounded-md text-base font-semibold text-fg-soft hover:bg-surface-sunken hover:text-fg transition-colors"
          >
            처음부터
          </button>
          <button
            ref={resumeRef}
            type="button"
            onClick={onResume}
            className="h-12 md:h-11 px-5 inline-flex items-center justify-center rounded-md text-base font-semibold bg-primary text-surface shadow-sm hover:bg-primary-hover hover:shadow-md active:bg-primary-pressed transition-colors"
          >
            이어서 작성
          </button>
        </div>
      </div>
    </div>
  );
}

export default ResumeDraftModal;
