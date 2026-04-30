'use client';
import * as React from 'react';

export type ToastTone = 'success' | 'info' | 'warning' | 'error';

export interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
}

interface ToastContextValue {
  show: (msg: string, tone?: ToastTone) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    // 안전 폴백: 토스트 컨텍스트가 없으면 콘솔로
    return {
      show: (msg, tone) => {
        if (typeof window !== 'undefined') {
          console.log(`[toast:${tone ?? 'info'}] ${msg}`);
        }
      },
    };
  }
  return ctx;
}

const TONE_CLASSES: Record<ToastTone, string> = {
  success: 'bg-success text-surface',
  info: 'bg-fg text-surface',
  warning: 'bg-warning text-fg',
  error: 'bg-danger text-surface',
};

let _id = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  const show = React.useCallback((message: string, tone: ToastTone = 'info') => {
    const id = ++_id;
    setItems((prev) => [...prev, { id, tone, message }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 2500);
  }, []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4 pb-[max(env(safe-area-inset-bottom),16px)] md:items-end md:right-4 md:left-auto"
      >
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className={[
              'pointer-events-auto max-w-[360px] px-4 py-3 rounded-md shadow-md text-sm font-semibold',
              TONE_CLASSES[t.tone],
            ].join(' ')}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
