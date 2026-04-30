'use client';
import * as React from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}

export function Modal({ open, onClose, title, children, actions }: ModalProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: 'var(--color-overlay)' }}
      onClick={onClose}
    >
      <div
        className="bg-surface rounded-[28px] shadow-lg p-6 w-[min(440px,90vw)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold text-fg">{title}</h2>
        {children && <div className="mt-3 text-base text-fg-soft">{children}</div>}
        {actions && (
          <div className="mt-6 flex justify-end gap-2">{actions}</div>
        )}
      </div>
    </div>
  );
}

export default Modal;
