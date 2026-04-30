import Link from 'next/link';
import { Wordmark } from '@/components/Wordmark';

export default function Home() {
  return (
    <main className="flex-1 flex flex-col">
      <section className="flex-1 px-5 py-10 md:py-16 flex flex-col items-start gap-6 max-w-[640px] mx-auto w-full">
        <Wordmark size="large" />
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-fg">
          함께 모여서<br />
          가능한 시간을 모아보세요
        </h1>
        <p className="text-base md:text-lg text-fg-soft max-w-[480px]">
          가입 없이 링크 한 번으로. 친구들이 가능한 시간을 드래그로 표시하면,
          다 같이 모이기 좋은 시간이 한눈에 보여요.
        </p>

        <Link
          href="/new"
          className="inline-flex items-center justify-center gap-2 rounded-md bg-primary text-surface text-base font-semibold h-12 px-6 shadow-sm hover:bg-primary-hover hover:shadow-md transition-colors"
        >
          약속 만들기
        </Link>

        <p className="text-sm text-muted">
          참여하러 왔다면 받은 링크를 직접 열어주세요.
        </p>
      </section>

      <section className="px-5 pb-12 max-w-[640px] mx-auto w-full">
        <h2 className="text-xl font-bold text-fg mb-4">어떻게 쓰나요?</h2>
        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <li className="bg-surface rounded-[20px] p-5 shadow-sm">
            <span className="inline-block text-xs font-bold px-2 py-0.5 rounded-full bg-accent text-fg">1</span>
            <h3 className="mt-2 text-lg font-bold text-fg">약속 만들기</h3>
            <p className="mt-1 text-sm text-fg-soft">
              이름과 날짜·시간 범위를 정하고 링크를 받아요.
            </p>
          </li>
          <li className="bg-surface rounded-[20px] p-5 shadow-sm">
            <span className="inline-block text-xs font-bold px-2 py-0.5 rounded-full bg-accent text-fg">2</span>
            <h3 className="mt-2 text-lg font-bold text-fg">링크 공유</h3>
            <p className="mt-1 text-sm text-fg-soft">
              카톡 등으로 친구들에게 링크를 보내요.
            </p>
          </li>
          <li className="bg-surface rounded-[20px] p-5 shadow-sm">
            <span className="inline-block text-xs font-bold px-2 py-0.5 rounded-full bg-accent text-fg">3</span>
            <h3 className="mt-2 text-lg font-bold text-fg">드래그로 시간 선택</h3>
            <p className="mt-1 text-sm text-fg-soft">
              가능/불가능 시간을 드래그로 빠르게 표시해요.
            </p>
          </li>
          <li className="bg-surface rounded-[20px] p-5 shadow-sm">
            <span className="inline-block text-xs font-bold px-2 py-0.5 rounded-full bg-accent text-fg">4</span>
            <h3 className="mt-2 text-lg font-bold text-fg">참여 현황 보기</h3>
            <p className="mt-1 text-sm text-fg-soft">
              히트맵과 추천 시간으로 모두가 모이기 좋은 시간을 한눈에.
            </p>
          </li>
        </ol>
      </section>
    </main>
  );
}
