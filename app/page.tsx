import Link from 'next/link';
import { AdSlot } from '@/components/AdSlot';
import { RecentEvents } from '@/components/RecentEvents';
import { Wordmark } from '@/components/Wordmark';

export default function Home() {
  return (
    <main className="flex-1 flex flex-col">
      {/* Hero */}
      <section className="px-5 pt-12 pb-14 md:pt-20 md:pb-20">
        <div className="max-w-[640px] mx-auto w-full flex flex-col items-center text-center gap-7">
          {/* 워드마크 + 부드러운 후광 */}
          <div className="relative inline-flex items-center justify-center">
            <span
              aria-hidden
              className="absolute inset-0 -z-10 blur-3xl opacity-60"
              style={{
                background:
                  'radial-gradient(closest-side, var(--color-primary-soft), transparent 70%)',
              }}
            />
            <Wordmark size="large" />
          </div>

          {/* 즐거움 강조 카피: 함께 모여서 즐기자! */}
          <h1 className="text-3xl md:text-5xl font-normal tracking-tight text-fg leading-[1.2]">
            <span className="sr-only">함께 모여서 즐기자!</span>
            <span aria-hidden>
              함께 모여서{' '}
              <span className="font-bold" style={{ color: 'var(--color-primary)' }}>즐기자!</span>
            </span>
          </h1>

          <p className="text-base md:text-lg text-fg-soft max-w-[480px]">
            가입 없이 링크 한 번으로. 친구들이 가능한 시간을 드래그로 표시하면,
            다 같이 모이기 좋은 시간이 한눈에 보여요.
          </p>

          {/* CTA */}
          <div className="flex flex-col items-center gap-3 pt-2">
            <Link
              href="/new"
              className="inline-flex items-center justify-center gap-2 rounded-pill bg-primary text-on-primary text-base md:text-lg font-semibold h-14 px-8 hover:bg-primary-hover active:bg-primary-pressed transition-colors"
            >
              약속 만들기
              <span aria-hidden className="text-lg">→</span>
            </Link>
            <p className="text-sm text-muted">
              참여하러 왔다면 받은 링크를 직접 열어주세요.
            </p>
          </div>
        </div>
      </section>

      <RecentEvents />

      {/* How-to 카드 그리드 */}
      <section className="px-5 pb-16 md:pb-20">
        <div className="max-w-[960px] mx-auto w-full">
          <div className="flex items-center gap-2 mb-6">
            <span
              aria-hidden
              className="inline-block w-2 h-2 rounded-full"
              style={{ background: 'var(--color-primary)' }}
            />
            <h2 className="text-xl md:text-2xl font-bold text-fg">
              어떻게 쓰나요?
            </h2>
          </div>

          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <li className="bg-surface rounded-[20px] p-5 md:p-6 shadow-sm border border-border hover:shadow-md transition-shadow">
              <span
                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-extrabold"
                style={{
                  background: 'var(--color-primary-soft)',
                  color: 'var(--color-primary-pressed)',
                }}
              >
                1
              </span>
              <h3 className="mt-4 text-lg font-bold text-fg">약속 만들기</h3>
              <p className="mt-1.5 text-sm text-fg-soft leading-relaxed">
                이름과 날짜·시간 범위를 정하고 링크를 받아요.
              </p>
            </li>
            <li className="bg-surface rounded-[20px] p-5 md:p-6 shadow-sm border border-border hover:shadow-md transition-shadow">
              <span
                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-extrabold"
                style={{
                  background: 'var(--color-accent-soft)',
                  color: 'var(--color-fg)',
                }}
              >
                2
              </span>
              <h3 className="mt-4 text-lg font-bold text-fg">링크 공유</h3>
              <p className="mt-1.5 text-sm text-fg-soft leading-relaxed">
                카톡 등으로 친구들에게 링크를 보내요.
              </p>
            </li>
            <li className="bg-surface rounded-[20px] p-5 md:p-6 shadow-sm border border-border hover:shadow-md transition-shadow">
              <span
                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-extrabold"
                style={{
                  background: 'var(--color-secondary-soft)',
                  color: 'var(--color-secondary-hover)',
                }}
              >
                3
              </span>
              <h3 className="mt-4 text-lg font-bold text-fg">
                드래그로 시간 선택
              </h3>
              <p className="mt-1.5 text-sm text-fg-soft leading-relaxed">
                가능/불가능 시간을 드래그로 빠르게 표시해요.
              </p>
            </li>
            <li className="bg-surface rounded-[20px] p-5 md:p-6 shadow-sm border border-border hover:shadow-md transition-shadow">
              <span
                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-extrabold"
                style={{
                  background: 'var(--color-success-soft)',
                  color: 'var(--color-success)',
                }}
              >
                4
              </span>
              <h3 className="mt-4 text-lg font-bold text-fg">참여 현황 보기</h3>
              <p className="mt-1.5 text-sm text-fg-soft leading-relaxed">
                히트맵과 추천 시간으로 모이기 좋은 시간을 한눈에.
              </p>
            </li>
          </ol>
        </div>
      </section>

      <section className="px-5 pb-16 md:pb-20">
        <AdSlot slot="landing" className="max-w-[960px] mx-auto w-full" />
      </section>
    </main>
  );
}
