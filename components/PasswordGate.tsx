'use client';
import * as React from 'react';
import { Wordmark } from './Wordmark';
import { Input } from './Input';
import { Button } from './Button';

interface PasswordGateProps {
  onSubmit: (password: string) => Promise<{ ok: boolean; error?: string }>;
}

export function PasswordGate({ onSubmit }: PasswordGateProps) {
  const [pw, setPw] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    const res = await onSubmit(pw);
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? '비밀번호가 일치하지 않아요');
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <form
        onSubmit={submit}
        className="w-full max-w-[400px] bg-surface rounded-[28px] shadow-lg p-8 flex flex-col gap-5"
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <Wordmark size="small" />
          <h1 className="text-lg font-bold text-fg">
            비밀번호가 필요한 이벤트예요
          </h1>
          <p className="text-sm text-fg-soft">
            초대해 준 친구에게 비밀번호를 받아 입력해주세요
          </p>
        </div>

        <Input
          type="password"
          label="비밀번호"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          autoFocus
          autoComplete="off"
          error={error}
        />

        <Button type="submit" loading={loading} fullWidth>
          들어가기
        </Button>
      </form>
    </div>
  );
}

export default PasswordGate;
