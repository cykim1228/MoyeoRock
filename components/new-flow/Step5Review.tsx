'use client';
import * as React from 'react';
import { Input } from '@/components/Input';
import { StepLayout } from './StepLayout';
import { ReviewCard, type ReviewCardItem } from './ReviewCard';
import type { SlugMode } from './Step4Link';
import type { Granularity } from '@/lib/types';

interface Step5ReviewProps {
  // 검토용 데이터
  name: string;
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  granularity: Granularity;
  timeStart: number;
  timeEnd: number;
  slugMode: SlugMode;
  slug: string;
  // 비밀번호
  accessPassword: string;
  adminPassword: string;
  setAccessPassword: (v: string) => void;
  setAdminPassword: (v: string) => void;
  // 액션
  onJump: (step: number) => void;
  showError: boolean;
  submitting: boolean;
}

function shortDate(s: string): string {
  // YYYY-MM-DD → M/D
  if (!s) return '';
  const [, m, d] = s.split('-');
  return `${Number(m)}/${Number(d)}`;
}

export function Step5Review({
  name,
  dateStart,
  dateEnd,
  excludedDates,
  granularity,
  timeStart,
  timeEnd,
  slugMode,
  slug,
  accessPassword,
  adminPassword,
  setAccessPassword,
  setAdminPassword,
  onJump,
  showError,
  submitting,
}: Step5ReviewProps) {
  const items: ReviewCardItem[] = [
    {
      key: 'name',
      label: '이름',
      value: name || '(미입력)',
      onEdit: () => onJump(1),
      editAriaLabel: '이름 수정하기',
    },
    {
      key: 'dates',
      label: '날짜',
      value:
        dateStart && dateEnd
          ? `${dateStart} ~ ${dateEnd}`
          : '(미입력)',
      hint:
        excludedDates.length > 0
          ? `제외: ${excludedDates.map(shortDate).join(', ')}`
          : undefined,
      onEdit: () => onJump(2),
      editAriaLabel: '날짜 수정하기',
    },
    {
      key: 'times',
      label: '시간',
      value:
        granularity === 'date'
          ? '날짜만 (시간대 무관)'
          : `매일 ${timeStart}시 ~ ${timeEnd}시`,
      onEdit: () => onJump(3),
      editAriaLabel: '시간 수정하기',
    },
    {
      key: 'link',
      label: '링크',
      value:
        slugMode === 'auto'
          ? 'zzanzzan.vercel.app/moyeorock/e/(자동 생성)'
          : `zzanzzan.vercel.app/moyeorock/e/${slug.trim() || '(미입력)'}`,
      onEdit: () => onJump(4),
      editAriaLabel: '링크 수정하기',
    },
  ];

  const adminEmpty = adminPassword.length === 0;
  const adminError =
    showError && adminEmpty ? '관리 비밀번호를 적어주세요' : null;

  return (
    <StepLayout
      headline="마지막으로 확인해주세요"
      description="비밀번호를 정한 뒤 약속을 만들면 친구들에게 보낼 링크가 만들어져요."
    >
      <ReviewCard items={items} disabled={submitting} />
      <div className="flex flex-col gap-4">
        <Input
          label="접근 비밀번호 (선택)"
          type="password"
          autoComplete="new-password"
          value={accessPassword}
          onChange={(e) => setAccessPassword(e.target.value)}
          helper="설정하면 비밀번호를 아는 사람만 참여할 수 있어요. 비워두면 누구나 참여 가능"
          disabled={submitting}
        />
        <Input
          label="관리 비밀번호 (필수)"
          type="password"
          autoComplete="new-password"
          value={adminPassword}
          onChange={(e) => setAdminPassword(e.target.value)}
          helper="이벤트 수정/삭제에 필요해요. 잊으면 복구할 수 없으니 잘 기억해주세요"
          error={adminError}
          disabled={submitting}
          required
        />
      </div>
    </StepLayout>
  );
}

export default Step5Review;
