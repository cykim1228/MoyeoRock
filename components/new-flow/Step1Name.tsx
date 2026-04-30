'use client';
import * as React from 'react';
import { Input } from '@/components/Input';
import { StepLayout } from './StepLayout';

interface Step1NameProps {
  name: string;
  setName: (v: string) => void;
  showError: boolean;
}

const MAX = 80;

export function Step1Name({ name, setName, showError }: Step1NameProps) {
  const trimmed = name.trim();
  const empty = trimmed.length === 0;
  const tooLong = trimmed.length > MAX;
  const error = showError
    ? empty
      ? '약속 이름을 적어주세요'
      : tooLong
        ? '이름이 너무 길어요 (최대 80자)'
        : null
    : null;
  const counterTone =
    name.length > MAX
      ? 'text-danger'
      : name.length >= MAX - 8
        ? 'text-warning'
        : 'text-muted';

  return (
    <StepLayout
      headline="어떤 약속이에요?"
      description="친구들이 보고 알아볼 수 있는 이름이면 충분해요."
    >
      <Input
        aria-label="약속 이름"
        placeholder="예: 금요일 저녁, 4월 둘째주 스터디"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={MAX}
        autoFocus
        error={error}
      />
      <p className={['text-xs text-right', counterTone].join(' ')}>
        {name.length} / {MAX}
      </p>
    </StepLayout>
  );
}

export default Step1Name;
