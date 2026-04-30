import * as React from 'react';
import { Wordmark } from './Wordmark';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 gap-3">
      <div className="opacity-60">
        <Wordmark size="small" />
      </div>
      <h3 className="text-lg font-bold text-fg">{title}</h3>
      {description && (
        <p className="text-base text-fg-soft max-w-[280px]">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export default EmptyState;
