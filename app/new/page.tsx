'use client';

import * as React from 'react';
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ToastProvider, useToast } from '@/components/Toast';
import { StepProgress } from '@/components/new-flow/StepProgress';
import { StepHeader } from '@/components/new-flow/StepHeader';
import { BottomActions } from '@/components/new-flow/BottomActions';
import { ResumeDraftModal } from '@/components/new-flow/ResumeDraftModal';
import { Step1Name } from '@/components/new-flow/Step1Name';
import { Step2Dates } from '@/components/new-flow/Step2Dates';
import { Step3Times } from '@/components/new-flow/Step3Times';
import { Step4Link, type SlugMode } from '@/components/new-flow/Step4Link';
import { Step5Review } from '@/components/new-flow/Step5Review';
import {
  StepNameSchema,
  StepDatesSchema,
  StepTimesSchema,
  StepLinkSchema,
  StepReviewSchema,
  MAX_RANGE_DAYS,
} from '@/lib/validation';
import { activeDates, expandDateRange } from '@/lib/dates';
import {
  safeClearDraft,
  safeReadDraft,
  safeWriteDraft,
  isStorageAvailable,
  DRAFT_RESUME_WINDOW_MS,
  type DraftPayload,
} from '@/components/new-flow/draftCache';
import type { CreateEventInput, Granularity } from '@/lib/types';
import { BASE_PATH, withBasePath } from '@/lib/paths';

function clampStep(raw: string | null): number {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 5) return 1;
  return n;
}

// step별 활성 조건 검사 — zod 부분 스키마 사용
function isStepValid(step: number, s: FormState): boolean {
  switch (step) {
    case 1:
      return StepNameSchema.safeParse({ name: s.name }).success;
    case 2: {
      const base = StepDatesSchema.safeParse({
        dateStart: s.dateStart,
        dateEnd: s.dateEnd,
        excludedDates: s.excludedDates,
      });
      if (!base.success) return false;
      const all = expandDateRange(s.dateStart, s.dateEnd);
      if (all.length < 1 || all.length > MAX_RANGE_DAYS) return false;
      const active = activeDates(s.dateStart, s.dateEnd, s.excludedDates);
      return active.length >= 1;
    }
    case 3:
      return StepTimesSchema.safeParse({
        granularity: s.granularity,
        timeStart: s.timeStart,
        timeEnd: s.timeEnd,
      }).success;
    case 4:
      return StepLinkSchema.safeParse({
        slugMode: s.slugMode,
        slug: s.slug,
      }).success;
    case 5:
      return StepReviewSchema.safeParse({
        accessPassword: s.accessPassword,
        adminPassword: s.adminPassword,
      }).success;
    default:
      return false;
  }
}

interface FormState {
  name: string;
  dateStart: string;
  dateEnd: string;
  excludedDates: string[];
  granularity: Granularity;
  timeStart: number;
  timeEnd: number;
  slugMode: SlugMode;
  slug: string;
  accessPassword: string;
  adminPassword: string;
}

const INITIAL_STATE: FormState = {
  name: '',
  dateStart: '',
  dateEnd: '',
  excludedDates: [],
  granularity: 'hour',
  timeStart: 18,
  timeEnd: 22,
  slugMode: 'auto',
  slug: '',
  accessPassword: '',
  adminPassword: '',
};

function NewEventInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  // step URL → number
  const rawStep = searchParams.get('step');
  const urlStep = clampStep(rawStep);

  const [state, setState] = React.useState<FormState>(INITIAL_STATE);
  const [submitting, setSubmitting] = React.useState(false);
  const [showError, setShowError] = React.useState(false); // 다음 클릭 후 에러 표시
  const [slugServerError, setSlugServerError] = React.useState<string | null>(null);
  const [resumeOpen, setResumeOpen] = React.useState(false);
  const [resumeLastStep, setResumeLastStep] = React.useState<number | null>(null);
  const initRef = React.useRef(false);
  const storageWarnedRef = React.useRef(false);

  // 라우터 헬퍼
  const goStep = React.useCallback(
    (n: number, opts?: { replace?: boolean }) => {
      const target = `/new?step=${Math.max(1, Math.min(5, n))}`;
      if (opts?.replace) router.replace(target);
      else router.push(target);
    },
    [router],
  );

  // ── 진입 시 1회: 캐시 복원 + 가드 + 모달 ─────────────────────
  React.useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    // 1) step 파라미터가 없거나 1~5 외 값이면 step=1로 정규화
    if (rawStep == null || !/^[1-5]$/.test(rawStep)) {
      // 라우터 정규화는 캐시 처리 이후에 수행 (모달 진입 시 step=1이 자연스러움)
    }

    // 2) localStorage 차단 확인
    const storageOk = isStorageAvailable();
    if (!storageOk && !storageWarnedRef.current) {
      storageWarnedRef.current = true;
      toast.show(
        '임시 저장이 꺼져있어요. 새로고침 시 입력이 사라져요',
        'warning',
      );
    }

    // 3) 캐시 읽기
    const draft = storageOk ? safeReadDraft() : null;

    if (draft) {
      const age = Date.now() - draft.savedAt;
      if (age < DRAFT_RESUME_WINDOW_MS && (rawStep == null || urlStep === 1)) {
        // 5분 이내 + 첫 진입(step 없음 or step=1) → 모달
        setResumeOpen(true);
        setResumeLastStep(draft.lastStep);
        // 데이터는 아직 복원하지 않음(모달에서 결정)
      } else {
        // 5분~24h: 백그라운드 자동 복원 (모달 없음)
        setState((prev) => ({
          ...prev,
          ...draft.payload,
        }));
        // step 파라미터 없으면 lastStep으로
        if (rawStep == null) {
          goStep(draft.lastStep, { replace: true });
          return;
        }
      }
    }

    // step 파라미터 정규화 (캐시 무시 시점에서)
    if (rawStep == null || !/^[1-5]$/.test(rawStep)) {
      goStep(1, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── 진입 시 가드: step=N (N>1) 직접 진입 시 1~N-1 검증 ────────
  // 메모리 + 캐시(이미 위 effect에서 복원됨) 합쳐서 검사
  React.useEffect(() => {
    if (!initRef.current) return; // 첫 진입 effect 끝난 뒤
    if (resumeOpen) return; // 모달 열린 동안은 가드 보류
    if (urlStep <= 1) return;
    for (let i = 1; i < urlStep; i++) {
      if (!isStepValid(i, state)) {
        toast.show('처음부터 작성해주세요', 'info');
        goStep(1, { replace: true });
        return;
      }
    }
    // 가드 통과 시 에러 표시 리셋 (새 step 진입)
    setShowError(false);
    setSlugServerError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlStep, resumeOpen]);

  // ── 임시 캐시 저장 헬퍼 (비밀번호 제외) ────────────────────────
  const saveDraft = React.useCallback(
    (lastStep: number, snapshot: FormState) => {
      const payload: DraftPayload = {
        name: snapshot.name,
        dateStart: snapshot.dateStart,
        dateEnd: snapshot.dateEnd,
        excludedDates: snapshot.excludedDates,
        granularity: snapshot.granularity,
        timeStart: snapshot.timeStart,
        timeEnd: snapshot.timeEnd,
        slugMode: snapshot.slugMode,
        slug: snapshot.slug,
      };
      safeWriteDraft({
        payload,
        savedAt: Date.now(),
        lastStep,
      });
    },
    [],
  );

  // ── "다음" / "약속 만들기" ──────────────────────────────────
  const onNext = React.useCallback(async () => {
    if (!isStepValid(urlStep, state)) {
      setShowError(true);
      return;
    }
    setShowError(false);

    if (urlStep < 5) {
      // 캐시 갱신 + 다음 step
      saveDraft(urlStep, state);
      goStep(urlStep + 1);
      return;
    }

    // step 5 → 제출
    setSubmitting(true);
    setSlugServerError(null);

    const payload: CreateEventInput = {
      name: state.name.trim(),
      dateStart: state.dateStart,
      dateEnd: state.dateEnd,
      excludedDates: state.excludedDates,
      timeStart: state.granularity === 'date' ? 0 : state.timeStart,
      timeEnd: state.granularity === 'date' ? 24 : state.timeEnd,
      granularity: state.granularity,
      slug:
        state.slugMode === 'custom'
          ? state.slug.trim() || undefined
          : undefined,
      accessPassword: state.accessPassword || undefined,
      adminPassword: state.adminPassword,
    };

    try {
      const res = await fetch(withBasePath('/api/events'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as { slug: string };
        safeClearDraft();
        const url = `${window.location.origin}${BASE_PATH}/e/${data.slug}`;
        // 4단계 fallback (silent — 실패해도 navigation은 진행)
        let copied = false;
        if (
          typeof navigator !== 'undefined' &&
          navigator.clipboard &&
          typeof navigator.clipboard.writeText === 'function'
        ) {
          try {
            await navigator.clipboard.writeText(url);
            copied = true;
          } catch {
            /* fallthrough */
          }
        }
        if (!copied) {
          try {
            const ta = document.createElement('textarea');
            ta.value = url;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            ta.style.left = '-9999px';
            ta.style.top = '0';
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            copied = document.execCommand('copy');
            document.body.removeChild(ta);
          } catch {
            /* fallthrough */
          }
        }
        if (copied) {
          toast.show('링크가 복사됐어요', 'success');
        } else {
          toast.show('이벤트가 만들어졌어요', 'success');
        }
        router.replace(`/e/${data.slug}`);
        return;
      }
      const data = await res.json().catch(() => null);
      const code = data?.error?.code as string | undefined;
      const msg =
        (data?.error?.message as string | undefined) ??
        '잠시 후 다시 시도해주세요';
      if (code === 'SLUG_TAKEN') {
        // step 5에 머무르며 검토 카드에 인라인 에러 노출 + 안내 토스트.
        // 사용자가 "링크" 행의 "수정" 버튼으로 step 4 로 직접 이동해 변경하도록 한다.
        setSlugServerError(
          '이미 사용 중인 링크예요. 위 "링크" 항목의 수정으로 다른 이름을 골라주세요.',
        );
        toast.show('이미 사용 중인 링크예요. "링크" 옆 수정을 눌러 바꿔주세요.', 'error');
      } else if (code === 'INVALID_INPUT') {
        toast.show(msg, 'error');
      } else {
        toast.show(msg, 'error');
      }
    } catch {
      toast.show('네트워크 오류예요. 잠시 후 다시 시도해주세요', 'error');
    } finally {
      setSubmitting(false);
    }
  }, [urlStep, state, goStep, router, saveDraft, toast]);

  // ── "이전" ─────────────────────────────────────────────────
  const onPrev = React.useCallback(() => {
    if (urlStep === 1) {
      // 홈으로 (캐시 보존)
      router.push('/');
      return;
    }
    // history 기반 뒤로
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
      return;
    }
    goStep(urlStep - 1);
  }, [urlStep, router, goStep]);

  // ── "X" 닫기 ──────────────────────────────────────────────
  const onClose = React.useCallback(() => {
    toast.show(
      '잠시 멈춰뒀어요. 다시 돌아와서 이어서 작성할 수 있어요',
      'info',
    );
    router.push('/');
  }, [router, toast]);

  // ── ReviewCard "수정" 점프 ─────────────────────────────────
  const onJump = React.useCallback(
    (step: number) => {
      goStep(step);
    },
    [goStep],
  );

  // ── 모달 액션 ──────────────────────────────────────────────
  const handleResume = React.useCallback(() => {
    const draft = safeReadDraft();
    if (draft) {
      setState((prev) => ({ ...prev, ...draft.payload }));
      setResumeOpen(false);
      const target = Math.max(1, Math.min(5, draft.lastStep ?? 1));
      goStep(target, { replace: true });
    } else {
      setResumeOpen(false);
    }
    setResumeLastStep(null);
  }, [goStep]);

  const handleDiscard = React.useCallback(() => {
    safeClearDraft();
    setState(INITIAL_STATE);
    setResumeOpen(false);
    setResumeLastStep(null);
    toast.show('처음부터 작성할게요', 'info');
    goStep(1, { replace: true });
  }, [goStep, toast]);

  // 다음 활성 여부
  const canProceed = isStepValid(urlStep, state);

  return (
    <main className="flex-1 flex flex-col bg-bg">
      <StepHeader step={urlStep} onBack={onPrev} onClose={onClose} />
      <StepProgress current={urlStep} />
      <div className="flex-1">
        {urlStep === 1 && (
          <Step1Name
            name={state.name}
            setName={(v) => setState((s) => ({ ...s, name: v }))}
            showError={showError}
          />
        )}
        {urlStep === 2 && (
          <Step2Dates
            dateStart={state.dateStart}
            dateEnd={state.dateEnd}
            excludedDates={state.excludedDates}
            onChange={(next) =>
              setState((s) => ({
                ...s,
                dateStart: next.dateStart,
                dateEnd: next.dateEnd,
                excludedDates: next.excludedDates,
              }))
            }
            showError={showError}
          />
        )}
        {urlStep === 3 && (
          <Step3Times
            granularity={state.granularity}
            timeStart={state.timeStart}
            timeEnd={state.timeEnd}
            onChange={(next) =>
              setState((s) => ({
                ...s,
                granularity: next.granularity,
                timeStart: next.timeStart,
                timeEnd: next.timeEnd,
              }))
            }
            showError={showError}
          />
        )}
        {urlStep === 4 && (
          <Step4Link
            slugMode={state.slugMode}
            slug={state.slug}
            setSlugMode={(m) => {
              setState((s) => ({ ...s, slugMode: m }));
              setSlugServerError(null);
            }}
            setSlug={(v) => {
              setState((s) => ({ ...s, slug: v }));
              setSlugServerError(null);
            }}
            showError={showError}
            externalError={slugServerError}
          />
        )}
        {urlStep === 5 && (
          <Step5Review
            name={state.name}
            dateStart={state.dateStart}
            dateEnd={state.dateEnd}
            excludedDates={state.excludedDates}
            granularity={state.granularity}
            timeStart={state.timeStart}
            timeEnd={state.timeEnd}
            slugMode={state.slugMode}
            slug={state.slug}
            accessPassword={state.accessPassword}
            adminPassword={state.adminPassword}
            setAccessPassword={(v) =>
              setState((s) => ({ ...s, accessPassword: v }))
            }
            setAdminPassword={(v) =>
              setState((s) => ({ ...s, adminPassword: v }))
            }
            onJump={onJump}
            showError={showError}
            submitting={submitting}
          />
        )}
      </div>
      <BottomActions
        step={urlStep}
        canProceed={canProceed}
        submitting={submitting}
        onPrev={onPrev}
        onNext={onNext}
      />
      <ResumeDraftModal
        open={resumeOpen}
        onResume={handleResume}
        onDiscard={handleDiscard}
      />
      {/* resumeLastStep는 모달에 안내용으로 보관(현재 UI에는 노출하지 않음) */}
      {resumeLastStep != null && null}
    </main>
  );
}

export default function Page() {
  return (
    <ToastProvider>
      <Suspense fallback={null}>
        <NewEventInner />
      </Suspense>
    </ToastProvider>
  );
}
