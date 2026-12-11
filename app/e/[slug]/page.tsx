'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Wordmark } from '@/components/Wordmark';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Tabs } from '@/components/Tabs';
import { TimeGrid } from '@/components/TimeGrid';
import { Heatmap } from '@/components/Heatmap';
import { ParticipantList } from '@/components/ParticipantList';
import { BestTimeCard } from '@/components/BestTimeCard';
import { AdSlot } from '@/components/AdSlot';
import { PasswordGate } from '@/components/PasswordGate';
import { EmptyState } from '@/components/EmptyState';
import { ToastProvider, useToast } from '@/components/Toast';
import { ModeSelector } from '@/components/ModeSelector';
import { ModeSwitchModal } from '@/components/ModeSwitchModal';
import { MetaChip, CalendarIcon, ClockIcon, MinusIcon } from '@/components/MetaChip';
import { ShareFallbackModal } from '@/components/ShareFallbackModal';
import type { EventPublic, ResponseMode, ResponsePublic, SlotKey, SubmitResponseInput } from '@/lib/types';
import { aggregateSlots, pickBestSlots } from '@/lib/score';
import { maskEmail, normalizeEmail } from '@/lib/email';
import { activeDates, expandDateRange, formatDateRange } from '@/lib/dates';
import { withBasePath } from '@/lib/paths';
import { rememberEvent } from '@/lib/recent';

type LoadState = 'loading' | 'gate' | 'ready' | 'notfound';
type ParticipateStep = 'identify' | 'mode' | 'grid';

interface ViewData {
  event: EventPublic;
  responses: ResponsePublic[];
}

// 응답에 저장된 mode 컬럼을 그대로 신뢰. 빈 배열 휴리스틱은 더 이상 필요 없음.
function detectModeFromResponse(r: ResponsePublic | undefined): ResponseMode {
  return r?.mode ?? 'available';
}

function EventPageInner() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? '';
  const router = useRouter();
  const toast = useToast();

  const [state, setState] = React.useState<LoadState>('loading');
  const [data, setData] = React.useState<ViewData | null>(null);
  const [tab, setTab] = React.useState<'participate' | 'status'>('participate');
  const [step, setStep] = React.useState<ParticipateStep>('identify');
  const [name, setName] = React.useState<string>('');
  const [email, setEmail] = React.useState<string>('');
  const [identifyErrors, setIdentifyErrors] = React.useState<{ name?: string; email?: string }>({});
  const [mode, setMode] = React.useState<ResponseMode>('available');
  const [available, setAvailable] = React.useState<Set<SlotKey>>(new Set());
  const [unavailable, setUnavailable] = React.useState<Set<SlotKey>>(new Set());
  const [submitting, setSubmitting] = React.useState(false);
  const [highlight, setHighlight] = React.useState<string | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [modeSwitchOpen, setModeSwitchOpen] = React.useState(false);
  const [shareFallback, setShareFallback] = React.useState<{ open: boolean; url: string }>({
    open: false,
    url: '',
  });

  const fetchEvent = React.useCallback(async () => {
    if (!slug) return;
    setState('loading');
    try {
      const res = await fetch(withBasePath(`/api/events/${encodeURIComponent(slug)}`), {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (res.status === 401) {
        setState('gate');
        return;
      }
      if (res.status === 404) {
        setState('notfound');
        return;
      }
      if (!res.ok) {
        toast.show('잠시 후 다시 시도해주세요', 'error');
        setState('notfound');
        return;
      }
      const v = (await res.json()) as ViewData;
      setData(v);
      setState('ready');
      rememberEvent(slug, v.event.name);
    } catch {
      toast.show('네트워크 오류예요', 'error');
      setState('notfound');
    }
  }, [slug, toast]);

  // 초기 로드: 한 번만 실행
  const didLoadRef = React.useRef(false);
  React.useEffect(() => {
    if (didLoadRef.current) return;
    didLoadRef.current = true;
    void fetchEvent();
    // localStorage `moyeolock:me` 자동 채움
    try {
      const raw = window.localStorage.getItem('moyeolock:me');
      if (raw) {
        const parsed = JSON.parse(raw) as { name?: string; email?: string };
        if (parsed.name) setName(parsed.name);
        if (parsed.email) setEmail(parsed.email);
      }
    } catch { /* ignore */ }
  }, [fetchEvent]);

  // 본인 식별 (이름 + 마스킹된 이메일 매칭)
  const myEmailNormalized = normalizeEmail(email);
  const myMasked = email ? maskEmail(myEmailNormalized) : '';

  const findMyResponse = React.useCallback(
    (d: ViewData | null): ResponsePublic | undefined => {
      if (!d) return undefined;
      return d.responses.find(
        (r) => r.emailMasked === myMasked && r.name === name.trim(),
      );
    },
    [myMasked, name],
  );

  const handleAccess = async (password: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(withBasePath(`/api/events/${encodeURIComponent(slug)}/access`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ accessPassword: password }),
      });
      if (res.ok) {
        await fetchEvent();
        return { ok: true };
      }
      const body = await res.json().catch(() => null);
      return { ok: false, error: body?.error?.message ?? '비밀번호가 일치하지 않아요' };
    } catch {
      return { ok: false, error: '네트워크 오류예요' };
    }
  };

  // identify → mode 진행
  const goNextFromIdentify = () => {
    const errs: typeof identifyErrors = {};
    const trimmedName = name.trim();
    if (!trimmedName) errs.name = '이름을 입력해주세요';
    if (!email.trim()) errs.email = '이메일을 입력해주세요';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = '올바른 이메일을 입력해주세요';
    }
    setIdentifyErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      window.localStorage.setItem(
        'moyeolock:me',
        JSON.stringify({ name: trimmedName, email: email.trim() }),
      );
    } catch {
      /* ignore */
    }

    // 자동 모드 감지 — 응답 row의 mode 컬럼을 그대로 신뢰
    const mine = findMyResponse(data);
    setMode(detectModeFromResponse(mine));
    setStep('mode');
  };

  // mode → grid 진행 (선택된 모드의 슬롯만 미리 채움)
  const goNextFromMode = () => {
    const mine = findMyResponse(data);
    if (mine) {
      if (mode === 'available') {
        setAvailable(new Set(mine.availableSlots));
        setUnavailable(new Set());
      } else {
        setAvailable(new Set());
        setUnavailable(new Set(mine.unavailableSlots));
      }
    } else {
      setAvailable(new Set());
      setUnavailable(new Set());
    }
    setStep('grid');
  };

  // grid → mode (모드 바꾸기 텍스트 링크 클릭) → 모달
  const requestModeChange = () => {
    setModeSwitchOpen(true);
  };

  const confirmModeChange = () => {
    // 현재 모드의 슬롯을 비움 + ModeSelector 화면으로 돌아감
    if (mode === 'available') setAvailable(new Set());
    else setUnavailable(new Set());
    setModeSwitchOpen(false);
    setStep('mode');
  };

  const cancelModeChange = () => {
    setModeSwitchOpen(false);
  };

  const submitResponse = async () => {
    if (!data) return;
    setSubmitting(true);
    // 클라이언트는 사용자가 명시적으로 클릭한 셀만 보냄 — 자동 가능 보완은 서버 집계에서 처리.
    const payloadAvailable = mode === 'available' ? Array.from(available) : [];
    const payloadUnavailable = mode === 'unavailable' ? Array.from(unavailable) : [];
    const payload: SubmitResponseInput = {
      name: name.trim(),
      email: email.trim(),
      mode,
      availableSlots: payloadAvailable,
      unavailableSlots: payloadUnavailable,
    };
    try {
      const res = await fetch(withBasePath(`/api/events/${encodeURIComponent(slug)}/responses`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        toast.show('비밀번호가 다시 필요해요', 'warning');
        setState('gate');
        return;
      }
      if (res.status === 404) {
        toast.show('이벤트가 삭제됐어요', 'error');
        router.replace('/');
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        toast.show(body?.error?.message ?? '잠시 후 다시 시도해주세요', 'error');
        return;
      }
      const v = (await res.json()) as ViewData;
      setData(v);
      toast.show('응답이 저장됐어요', 'success');
      setTab('status');
    } catch {
      toast.show('네트워크 오류예요', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // 공유 4단계 fallback 체인 (§39)
  // 1) navigator.share → 2) clipboard.writeText → 3) execCommand('copy') → 4) ShareFallbackModal
  const copyShareLink = React.useCallback(async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (!url) return;

    // 1) navigator.share — 사용자 취소(AbortError)는 silent return
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ url, title: data?.event.name ?? '모여락' });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return; // 사용자 취소: silent
        }
        // 그 외: 다음 단계로
      }
    }

    // 2) clipboard.writeText
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      try {
        await navigator.clipboard.writeText(url);
        toast.show('링크가 복사됐어요', 'success');
        return;
      } catch {
        // 다음 단계로
      }
    }

    // 3) textarea + execCommand('copy') — 비-secure context 폴백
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
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) {
        toast.show('링크가 복사됐어요', 'success');
        return;
      }
    } catch {
      // 다음 단계로
    }

    // 4) ShareFallbackModal — URL 표시
    setShareFallback({ open: true, url });
  }, [data?.event.name, toast]);

  if (state === 'loading') {
    return (
      <main className="flex-1 min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-[480px] mx-auto w-full text-center">
          <p className="text-fg-soft">불러오는 중...</p>
        </div>
      </main>
    );
  }
  if (state === 'gate') {
    return (
      <main className="flex-1 flex flex-col">
        <PasswordGate onSubmit={handleAccess} />
      </main>
    );
  }
  if (state === 'notfound' || !data) {
    return (
      <main className="flex-1 min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4">
        <div className="max-w-[480px] mx-auto w-full flex flex-col items-center gap-4 text-center">
          <Wordmark size="medium" />
          <h1 className="text-xl font-bold text-fg">존재하지 않는 이벤트예요</h1>
          <Link
            href="/"
            className="text-sm text-secondary underline-offset-4 hover:underline"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </main>
    );
  }

  const { event, responses } = data;

  const stats = aggregateSlots({
    dateStart: event.dateStart,
    dateEnd: event.dateEnd,
    excludedDates: event.excludedDates,
    timeStart: event.timeStart,
    timeEnd: event.timeEnd,
    responses: responses.map((r) => ({
      name: r.name,
      mode: r.mode,
      availableSlots: r.availableSlots,
      unavailableSlots: r.unavailableSlots,
    })),
  });
  const best = pickBestSlots(stats, 3);

  // 가능/불가 양쪽 카운터 — 사용자가 현재 모드에서 명시적으로 칠한 셀 수.
  // 두 모드 완전 대칭:
  //  - 'unavailable' 모드일 때 자동 가능 셀 수 = active 슬롯 - 불가 셀 수
  //  - 'available' 모드일 때 자동 불가 셀 수 = active 슬롯 - 가능 셀 수
  // 'date' granularity는 시간대가 무의미하므로 active 슬롯 = 날짜 수 (각 날짜 1슬롯)
  const isDateMode = event.granularity === 'date';
  const totalActiveSlots = isDateMode
    ? activeDates(event.dateStart, event.dateEnd, event.excludedDates).length
    : activeDates(event.dateStart, event.dateEnd, event.excludedDates).length *
      Math.max(0, event.timeEnd - event.timeStart);
  const availableCount = available.size;
  const unavailableCount = unavailable.size;
  const autoAvailableCount =
    mode === 'unavailable'
      ? Math.max(0, totalActiveSlots - unavailableCount)
      : 0;
  const autoUnavailableCount =
    mode === 'available'
      ? Math.max(0, totalActiveSlots - availableCount)
      : 0;

  const totalDays = expandDateRange(event.dateStart, event.dateEnd).length;
  const totalHours = event.timeEnd - event.timeStart;
  // 카운터/카피용 단위 라벨 — 'date'면 "날짜", 'hour'면 "시간"
  const unitLabel = isDateMode ? '날짜' : '시간';

  return (
    <main className="flex-1 flex flex-col pb-10">
      <header className="bg-surface border-b border-border px-4 py-4 md:px-5">
        <div className="max-w-[920px] mx-auto flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
            <h1 className="text-xl sm:text-2xl font-extrabold text-fg break-keep min-w-0">
              {event.name}
            </h1>
            <div className="flex items-center gap-1 sm:gap-2 sm:shrink-0 justify-end self-end sm:self-auto">
              <button
                type="button"
                onClick={copyShareLink}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md text-sm font-semibold text-secondary hover:bg-secondary-soft hover:text-secondary-hover transition-colors"
              >
                <svg
                  aria-hidden="true"
                  width={14}
                  height={14}
                  viewBox="0 0 14 14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M11 5V2.5L13.5 5M11 2.5H4.5C3.4 2.5 2.5 3.4 2.5 4.5v6c0 1.1.9 2 2 2h6c1.1 0 2-.9 2-2V8" />
                  <path d="M7 8L13 2" />
                </svg>
                공유
              </button>
              <Link
                href={`/e/${encodeURIComponent(slug)}/manage`}
                className="inline-flex items-center h-9 px-3 rounded-md text-sm font-semibold text-fg-soft hover:bg-surface-sunken hover:text-fg transition-colors"
              >
                관리
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <MetaChip icon={<CalendarIcon />}>
              {formatDateRange(event.dateStart, event.dateEnd)} ({totalDays}일)
            </MetaChip>
            {event.granularity === 'date' ? (
              <MetaChip icon={<ClockIcon />} tone="muted">
                날짜만 (시간대 무관)
              </MetaChip>
            ) : (
              <MetaChip icon={<ClockIcon />}>
                {event.timeStart}시 ~ {event.timeEnd}시 ({totalHours}시간)
              </MetaChip>
            )}
            {event.excludedDates.length > 0 && (
              <MetaChip icon={<MinusIcon />} tone="muted">
                제외 {event.excludedDates.length}일
              </MetaChip>
            )}
          </div>

          <Tabs<'participate' | 'status'>
            value={tab}
            onChange={setTab}
            items={[
              { value: 'participate', label: '참여하기' },
              { value: 'status', label: '참여 현황' },
            ]}
          />
        </div>
      </header>

      <div className="flex-1 max-w-[920px] mx-auto w-full px-4 md:px-5 py-6 flex flex-col gap-6">
        {tab === 'participate' && step === 'identify' && (
          <section className="max-w-[480px] mx-auto w-full">
            <div className="bg-surface rounded-[20px] shadow-sm border border-border p-6 md:p-8 flex flex-col gap-5">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-1.5 inline-block rounded-full shrink-0"
                  style={{
                    width: 8,
                    height: 8,
                    background: 'var(--color-primary)',
                  }}
                />
                <div className="flex flex-col gap-1.5">
                  <h2 className="text-lg font-bold text-fg leading-tight">
                    이름과 이메일을 알려주세요
                  </h2>
                  <p className="text-sm text-fg-soft">
                    이전에 참여한 적이 있다면 같은 이름과 이메일로 입력하면 응답을 수정할 수 있어요.
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-4">
                <Input
                  label="이름"
                  placeholder="이름 또는 닉네임"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={40}
                  error={identifyErrors.name}
                />
                <Input
                  label="이메일"
                  type="email"
                  placeholder="이전에 참여했다면 같은 이메일을 입력하세요"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={identifyErrors.email}
                />
              </div>
              <Button onClick={goNextFromIdentify} fullWidth>
                다음
              </Button>
            </div>
          </section>
        )}

        {tab === 'participate' && step === 'mode' && (
          <section className="max-w-[640px] mx-auto w-full flex flex-col gap-5">
            <div className="bg-surface rounded-[20px] shadow-sm border border-border p-6 md:p-8">
              <ModeSelector value={mode} onChange={setMode} />
            </div>
            <div className="flex items-center gap-2 justify-end">
              <Button variant="secondary" onClick={() => setStep('identify')}>
                이전
              </Button>
              <Button onClick={goNextFromMode}>다음</Button>
            </div>
          </section>
        )}

        {tab === 'participate' && step === 'grid' && (
          <section className="max-w-[920px] mx-auto w-full flex flex-col gap-5">
            <div className="bg-surface-sunken rounded-[12px] px-4 py-3 flex items-center justify-between gap-3 flex-wrap border border-border">
              <div className="flex items-center gap-3 flex-wrap">
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                  style={{
                    background:
                      mode === 'available'
                        ? 'var(--color-primary-soft)'
                        : 'var(--color-danger-soft)',
                    color:
                      mode === 'available'
                        ? 'var(--color-primary-pressed)'
                        : 'var(--color-danger)',
                  }}
                >
                  {mode === 'available'
                    ? `가능한 ${unitLabel} 모드`
                    : `안 되는 ${unitLabel} 모드`}
                </span>
                <button
                  type="button"
                  onClick={requestModeChange}
                  className="text-sm font-semibold text-secondary hover:bg-secondary-soft rounded-md px-2 py-1 transition-colors"
                >
                  모드 바꾸기
                </button>
              </div>

              {/* 가능/불가 양쪽 카운터 — 현재 모드는 진하게, 다른 쪽은 보조 톤 */}
              <div className="flex items-center gap-2 text-sm">
                <span
                  className={[
                    'inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors',
                    mode === 'available'
                      ? 'bg-primary-soft font-bold'
                      : 'bg-surface font-medium',
                  ].join(' ')}
                  style={{
                    color:
                      mode === 'available'
                        ? 'var(--color-primary-pressed)'
                        : 'var(--color-fg-soft)',
                    border:
                      mode === 'available'
                        ? '1px solid transparent'
                        : '1px solid var(--color-border)',
                  }}
                  aria-label={
                    mode === 'available'
                      ? `가능 ${availableCount}개 (현재 표시 중)`
                      : `자동 가능 ${autoAvailableCount}개`
                  }
                >
                  <span aria-hidden>가능</span>
                  <span className="font-mono tabular-nums">
                    {mode === 'available' ? availableCount : autoAvailableCount}
                  </span>
                  {mode === 'unavailable' && autoAvailableCount > 0 && (
                    <span className="text-[10px] text-muted ml-0.5">자동</span>
                  )}
                </span>
                <span
                  className={[
                    'inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors',
                    mode === 'unavailable'
                      ? 'bg-danger-soft font-bold'
                      : 'bg-surface font-medium',
                  ].join(' ')}
                  style={{
                    color:
                      mode === 'unavailable'
                        ? 'var(--color-danger)'
                        : 'var(--color-fg-soft)',
                    border:
                      mode === 'unavailable'
                        ? '1px solid transparent'
                        : '1px solid var(--color-border)',
                  }}
                  aria-label={
                    mode === 'unavailable'
                      ? `불가 ${unavailableCount}개 (현재 표시 중)`
                      : `자동 불가 ${autoUnavailableCount}개`
                  }
                >
                  <span aria-hidden>불가</span>
                  <span className="font-mono tabular-nums">
                    {mode === 'unavailable' ? unavailableCount : autoUnavailableCount}
                  </span>
                  {mode === 'available' && autoUnavailableCount > 0 && (
                    <span className="text-[10px] text-muted ml-0.5">자동</span>
                  )}
                </span>
              </div>
            </div>

            {/* 모드별 안내 카피 — 사용자 멘탈 모델 정합 (두 모드 완전 대칭) */}
            <p className="text-xs text-muted -mt-2 px-1">
              {mode === 'available'
                ? `체크한 ${isDateMode ? '날짜' : '칸'}만 가능 ${unitLabel}으로 카운트돼요. ${isDateMode ? '비워둔 날짜' : '비워둔 칸'}은 자동으로 불가 처리돼요.`
                : `체크한 ${isDateMode ? '날짜' : '칸'}은 안 되는 ${unitLabel}이에요. ${isDateMode ? '나머지 날짜' : '나머지 칸'}은 자동으로 가능 처리돼요.`}
            </p>

            <TimeGrid
              dateStart={event.dateStart}
              dateEnd={event.dateEnd}
              excludedDates={event.excludedDates}
              timeStart={event.timeStart}
              timeEnd={event.timeEnd}
              granularity={event.granularity}
              available={available}
              unavailable={unavailable}
              mode={mode}
              onChange={(next) => {
                setAvailable(next.available);
                setUnavailable(next.unavailable);
              }}
              onDragStateChange={setIsDragging}
            />

            <div className="flex items-center gap-2 justify-end">
              <Button variant="secondary" onClick={() => setStep('mode')}>
                이전
              </Button>
              <Button onClick={submitResponse} loading={submitting}>
                확인
              </Button>
            </div>
          </section>
        )}

        {tab === 'status' && (
          <section className="max-w-[920px] mx-auto w-full flex flex-col gap-8">
            {responses.length === 0 ? (
              <div className="max-w-[480px] mx-auto w-full">
                <EmptyState
                  title="아직 아무도 응답하지 않았어요"
                  description="친구들에게 링크를 보내주세요"
                  action={
                    <Button variant="secondary" onClick={copyShareLink}>
                      링크 복사
                    </Button>
                  }
                />
              </div>
            ) : (
              <>
                <BestTimeCard best={best} granularity={event.granularity} />

                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className="inline-block rounded-full shrink-0"
                      style={{
                        width: 8,
                        height: 8,
                        background: 'var(--color-primary)',
                      }}
                    />
                    <h2 className="text-lg font-bold text-fg">전체 응답 현황</h2>
                  </div>
                  <Heatmap
                    dateStart={event.dateStart}
                    dateEnd={event.dateEnd}
                    excludedDates={event.excludedDates}
                    timeStart={event.timeStart}
                    timeEnd={event.timeEnd}
                    granularity={event.granularity}
                    responses={responses}
                    myEmailMasked={myMasked || undefined}
                    highlightedEmail={highlight}
                    isDragging={isDragging}
                  />
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h2 className="text-lg font-bold text-fg">
                      참여자 ({responses.length}명)
                    </h2>
                    <p className="text-xs text-muted">
                      참여자를 누르면 그 사람의 응답만 강조해 볼 수 있어요
                    </p>
                  </div>
                  <ParticipantList
                    responses={responses}
                    myEmailMasked={myMasked || undefined}
                    highlightedEmail={highlight}
                    onSelect={setHighlight}
                  />
                </div>

                <AdSlot slot="status" />

                <div className="flex justify-center pt-2 border-t border-border">
                  <div className="pt-4">
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setTab('participate');
                        setStep('identify');
                      }}
                    >
                      내 응답 수정하기
                    </Button>
                  </div>
                </div>
              </>
            )}
          </section>
        )}
      </div>

      <ModeSwitchModal
        open={modeSwitchOpen}
        onCancel={cancelModeChange}
        onConfirm={confirmModeChange}
      />

      <ShareFallbackModal
        open={shareFallback.open}
        url={shareFallback.url}
        onClose={() => setShareFallback({ open: false, url: '' })}
        onRetry={copyShareLink}
      />
    </main>
  );
}

export default function EventPage() {
  return (
    <ToastProvider>
      <EventPageInner />
    </ToastProvider>
  );
}
