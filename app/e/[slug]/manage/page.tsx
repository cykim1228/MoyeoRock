'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Wordmark } from '@/components/Wordmark';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';
import { DateRangePicker } from '@/components/DateRangePicker';
import { TimeRangePicker } from '@/components/TimeRangePicker';
import { ToastProvider, useToast } from '@/components/Toast';
import type { EventPublic } from '@/lib/types';
import { withBasePath } from '@/lib/paths';

type Phase = 'prompt' | 'editing';

interface PatchData {
  name: string;
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  timeStart: number;
  timeEnd: number;
  accessPasswordSet: boolean;       // UI 토글: 접근비번 사용 중인지
  newAccessPassword: string;        // 새로 설정할 접근비번 (비어있고 set이 false면 해제)
  removeAccessPassword: boolean;    // 명시적으로 해제할지
}

function ManageInner() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? '';
  const router = useRouter();
  const toast = useToast();

  const [phase, setPhase] = React.useState<Phase>('prompt');
  const [adminPassword, setAdminPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [verifying, setVerifying] = React.useState(false);
  const [event, setEvent] = React.useState<EventPublic | null>(null);
  const [patch, setPatch] = React.useState<PatchData | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const verify = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!adminPassword) return;
    setVerifying(true);
    setError(null);
    try {
      const res = await fetch(withBasePath(`/api/events/${encodeURIComponent(slug)}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ adminPassword }),
      });
      if (res.status === 404) {
        toast.show('존재하지 않는 이벤트예요', 'error');
        router.replace('/');
        return;
      }
      if (res.status === 401) {
        setError('비밀번호가 일치하지 않아요');
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error?.message ?? '잠시 후 다시 시도해주세요');
        return;
      }
      const v = (await res.json()) as { event: EventPublic };
      setEvent(v.event);
      setPatch({
        name: v.event.name,
        dateStart: v.event.dateStart,
        dateEnd: v.event.dateEnd,
        excludedDates: v.event.excludedDates,
        timeStart: v.event.timeStart,
        timeEnd: v.event.timeEnd,
        accessPasswordSet: v.event.hasAccessPassword,
        newAccessPassword: '',
        removeAccessPassword: false,
      });
      setPhase('editing');
    } catch {
      setError('네트워크 오류예요');
    } finally {
      setVerifying(false);
    }
  };

  const save = async () => {
    if (!patch) return;
    setSaving(true);
    try {
      // 'date' 이벤트는 시간을 patch에 포함하지 않음 (서버가 차단하지만 클라이언트도 정합)
      const innerPatch: Record<string, unknown> = {
        name: patch.name.trim(),
        dateStart: patch.dateStart,
        dateEnd: patch.dateEnd,
        excludedDates: patch.excludedDates,
      };
      if (event?.granularity !== 'date') {
        innerPatch.timeStart = patch.timeStart;
        innerPatch.timeEnd = patch.timeEnd;
      }
      const body: Record<string, unknown> = {
        adminPassword,
        patch: innerPatch,
      };
      if (patch.removeAccessPassword) innerPatch.accessPassword = null;
      else if (patch.newAccessPassword) innerPatch.accessPassword = patch.newAccessPassword;

      const res = await fetch(withBasePath(`/api/events/${encodeURIComponent(slug)}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(body),
      });
      if (res.status === 401) {
        setPhase('prompt');
        setError('비밀번호가 일치하지 않아요. 다시 입력해주세요.');
        return;
      }
      if (res.status === 404) {
        toast.show('존재하지 않는 이벤트예요', 'error');
        router.replace('/');
        return;
      }
      if (!res.ok) {
        const b = await res.json().catch(() => null);
        toast.show(b?.error?.message ?? '잠시 후 다시 시도해주세요', 'error');
        return;
      }
      const v = (await res.json()) as { event: EventPublic };
      setEvent(v.event);
      setPatch((p) =>
        p
          ? {
              ...p,
              accessPasswordSet: v.event.hasAccessPassword,
              newAccessPassword: '',
              removeAccessPassword: false,
            }
          : p,
      );
      toast.show('저장됐어요', 'success');
    } catch {
      toast.show('네트워크 오류예요', 'error');
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(withBasePath(`/api/events/${encodeURIComponent(slug)}`), {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ adminPassword }),
      });
      if (res.status === 401) {
        setError('비밀번호가 일치하지 않아요');
        setConfirmOpen(false);
        setPhase('prompt');
        return;
      }
      if (res.status === 404 || res.ok) {
        toast.show('삭제됐어요', 'success');
        router.replace('/');
        return;
      }
      const b = await res.json().catch(() => null);
      toast.show(b?.error?.message ?? '잠시 후 다시 시도해주세요', 'error');
    } catch {
      toast.show('네트워크 오류예요', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="flex-1 flex flex-col pb-28">
      <header className="px-5 pt-6 flex items-center justify-between">
        <Link href={`/e/${encodeURIComponent(slug)}`} aria-label="이벤트로 돌아가기">
          <Wordmark size="medium" />
        </Link>
      </header>

      <div className="flex-1 max-w-[560px] mx-auto w-full px-4 md:px-5 py-6 md:py-10 flex flex-col gap-6">
        <h1 className="text-2xl md:text-3xl font-extrabold text-fg">이벤트 관리</h1>

        {phase === 'prompt' && (
          <Card>
            <form onSubmit={verify} className="flex flex-col gap-4">
              <p className="text-sm text-fg-soft">관리 비밀번호를 입력해주세요.</p>
              <Input
                label="관리 비밀번호"
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                autoFocus
                error={error}
              />
              <Button type="submit" loading={verifying} disabled={!adminPassword}>
                확인
              </Button>
            </form>
          </Card>
        )}

        {phase === 'editing' && event && patch && (
          <>
            <Card>
              <h2 className="text-xl font-bold text-fg mb-3">약속 이름</h2>
              <Input
                label="이름"
                value={patch.name}
                onChange={(e) => setPatch({ ...patch, name: e.target.value })}
                maxLength={120}
              />
            </Card>

            <Card>
              <h2 className="text-xl font-bold text-fg mb-3">가능한 날짜</h2>
              <DateRangePicker
                dateStart={patch.dateStart}
                dateEnd={patch.dateEnd}
                excludedDates={patch.excludedDates}
                onChange={(next) => setPatch({ ...patch, ...next })}
              />
            </Card>

            {event.granularity === 'date' ? (
              <Card>
                <h2 className="text-xl font-bold text-fg mb-3">시간대</h2>
                <p className="text-sm text-fg-soft">
                  이 이벤트는 <strong>날짜만</strong> 정하는 모드예요. 시간대는 변경할 수 없어요.
                </p>
              </Card>
            ) : (
              <Card>
                <h2 className="text-xl font-bold text-fg mb-3">시간대</h2>
                <TimeRangePicker
                  timeStart={patch.timeStart}
                  timeEnd={patch.timeEnd}
                  onChange={(next) => setPatch({ ...patch, ...next })}
                />
              </Card>
            )}

            <Card>
              <h2 className="text-xl font-bold text-fg mb-3">접근 비밀번호</h2>
              <div className="flex flex-col gap-3">
                <p className="text-sm text-fg-soft">
                  현재 상태: {patch.accessPasswordSet ? '설정됨' : '없음 (누구나 접근)'}
                </p>
                <Input
                  label="새 접근 비밀번호"
                  type="password"
                  value={patch.newAccessPassword}
                  onChange={(e) =>
                    setPatch({
                      ...patch,
                      newAccessPassword: e.target.value,
                      removeAccessPassword: false,
                    })
                  }
                  helper="비밀번호를 변경하려면 입력하세요"
                  autoComplete="new-password"
                />
                {patch.accessPasswordSet && (
                  <label className="flex items-center gap-2 text-sm text-fg">
                    <input
                      type="checkbox"
                      checked={patch.removeAccessPassword}
                      onChange={(e) =>
                        setPatch({
                          ...patch,
                          removeAccessPassword: e.target.checked,
                          newAccessPassword: e.target.checked ? '' : patch.newAccessPassword,
                        })
                      }
                    />
                    접근 비밀번호 해제 (누구나 접근 가능하게 변경)
                  </label>
                )}
                <p className="text-xs text-muted">
                  관리 비밀번호 자체는 이 화면에서 변경할 수 없어요. 잊었다면 새 이벤트를 만들어주세요.
                </p>
              </div>
            </Card>

            <div className="flex items-center justify-between gap-3">
              <Button variant="danger" onClick={() => setConfirmOpen(true)}>
                이벤트 삭제
              </Button>
              <Button onClick={save} loading={saving}>
                저장
              </Button>
            </div>
          </>
        )}
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="이벤트를 삭제할까요?"
        actions={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={deleting}>
              취소
            </Button>
            <Button variant="danger-solid" onClick={doDelete} loading={deleting}>
              정말 삭제
            </Button>
          </>
        }
      >
        모든 응답이 같이 사라져요. 이 작업은 되돌릴 수 없어요.
      </Modal>
    </main>
  );
}

export default function ManagePage() {
  return (
    <ToastProvider>
      <ManageInner />
    </ToastProvider>
  );
}
